import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export async function POST(req: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase belum dikonfigurasi" }, { status: 503 });
  }

  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: "Server error" }, { status: 500 });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const orderId = typeof body?.orderId === "string" ? body.orderId : "";
  const paymentId = typeof body?.paymentId === "string" ? body.paymentId : "";
  const proofPath = typeof body?.proofPath === "string" ? body.proofPath : "";

  if (!orderId || !paymentId || !proofPath || !proofPath.startsWith(`${user.id}/`)) {
    return NextResponse.json(
      { error: "Data bukti pembayaran tidak valid" },
      { status: 400 }
    );
  }

  const adminClient = createAdminClient();
  const db = adminClient ?? supabase;

  const { data: order, error: orderErr } = await db
    .from("orders")
    .select("id, user_id, order_status, payment_status")
    .eq("id", orderId)
    .eq("user_id", user.id)
    .single();

  if (orderErr || !order) {
    return NextResponse.json({ error: "Pesanan tidak ditemukan" }, { status: 404 });
  }

  if (order.order_status === "Dibatalkan" || order.payment_status === "Berhasil") {
    return NextResponse.json(
      { error: "Pesanan ini tidak dapat menerima bukti pembayaran baru" },
      { status: 400 }
    );
  }

  const { error: payErr } = await db
    .from("payments")
    .update({
      proof_image_url: proofPath,
      payment_status: "Menunggu Verifikasi",
      rejection_reason: "",
    })
    .eq("id", paymentId)
    .eq("order_id", orderId);

  if (payErr) {
    return NextResponse.json({ error: payErr.message }, { status: 500 });
  }

  await db
    .from("orders")
    .update({
      payment_status: "Menunggu Verifikasi",
      order_status: "Verifikasi Pembayaran",
    })
    .eq("id", orderId)
    .eq("user_id", user.id);

  return NextResponse.json({ success: true });
}
