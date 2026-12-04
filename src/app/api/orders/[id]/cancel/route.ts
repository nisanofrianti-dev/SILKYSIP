import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { sanitizeText } from "@/lib/utils";

const CANCELLABLE_STATUSES = [
  "Pesanan Dibuat",
  "Menunggu Pembayaran",
  "Verifikasi Pembayaran",
];

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase belum dikonfigurasi" },
      { status: 503 }
    );
  }

  const supabase = await createClient();
  const adminClient = createAdminClient();
  if (!supabase || !adminClient) {
    return NextResponse.json(
      { error: "Konfigurasi server Supabase belum lengkap" },
      { status: 500 }
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const reason = sanitizeText(String(body?.reason ?? ""), 250);

  const { data: order, error: orderErr } = await adminClient
    .from("orders")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (orderErr || !order) {
    return NextResponse.json(
      { error: "Pesanan tidak ditemukan" },
      { status: 404 }
    );
  }

  if (order.order_status === "Dibatalkan") {
    return NextResponse.json(
      { error: "Pesanan ini sudah dibatalkan sebelumnya" },
      { status: 400 }
    );
  }

  if (
    order.payment_status === "Berhasil" ||
    !CANCELLABLE_STATUSES.includes(order.order_status)
  ) {
    return NextResponse.json(
      {
        error:
          "Pesanan yang sudah dibayar atau sedang diproses tidak dapat dibatalkan.",
      },
      { status: 400 }
    );
  }

  const cancelNote = reason
    ? `Dibatalkan pembeli: ${reason}`
    : "Dibatalkan oleh pembeli";
  const nextNotes = order.notes ? `${order.notes} | ${cancelNote}` : cancelNote;

  const { error: updateOrderErr } = await adminClient
    .from("orders")
    .update({
      order_status: "Dibatalkan",
      notes: nextNotes,
    })
    .eq("id", id)
    .eq("user_id", user.id);

  if (updateOrderErr) {
    return NextResponse.json(
      { error: updateOrderErr.message },
      { status: 500 }
    );
  }

  await adminClient
    .from("payments")
    .update({
      payment_status: "Ditolak",
      rejection_reason: cancelNote,
    })
    .eq("order_id", id);

  const { data: shipment } = await adminClient
    .from("shipments")
    .select("status_history")
    .eq("order_id", id)
    .maybeSingle();

  const history = Array.isArray(shipment?.status_history)
    ? shipment.status_history
    : [];

  await adminClient
    .from("shipments")
    .update({
      status_history: [
        ...history,
        {
          status: order.shipping_status,
          timestamp: new Date().toISOString(),
          note: cancelNote,
        },
      ],
      updated_at: new Date().toISOString(),
    })
    .eq("order_id", id);

  return NextResponse.json({
    success: true,
    order_status: "Dibatalkan",
    payment_status: "Ditolak",
    notes: nextNotes,
  });
}
