import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { OrderStatus, ShippingStatus } from "@/types/database";
import { sanitizeText } from "@/lib/utils";

const ORDER_TO_SHIPPING_MAP: Partial<Record<OrderStatus, ShippingStatus>> = {
  Diproses: "Pesanan diproses",
  "Siap Dikirim": "Siap dikirim",
  "Dalam Pengiriman": "Dalam pengiriman",
  Selesai: "Pesanan diterima",
};

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase belum dikonfigurasi" }, { status: 503 });
  }

  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: "Server error" }, { status: 500 });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();
  if (!profile || profile.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const nextOrderStatus = body?.orderStatus as OrderStatus | undefined;
  const courier = body?.courier !== undefined ? sanitizeText(String(body.courier), 100) : undefined;
  const trackingNumber =
    body?.trackingNumber !== undefined
      ? sanitizeText(String(body.trackingNumber), 100)
      : undefined;
  const nextShippingStatus = body?.shippingStatus as ShippingStatus | undefined;

  const { data: order, error: orderErr } = await supabase
    .from("orders")
    .select("*")
    .eq("id", id)
    .single();

  if (orderErr || !order) {
    return NextResponse.json({ error: "Pesanan tidak ditemukan" }, { status: 404 });
  }

  if (
    nextOrderStatus === "Dibatalkan" &&
    (order.payment_status === "Berhasil" || order.order_status === "Selesai")
  ) {
    return NextResponse.json(
      {
        error:
          "Pesanan yang pembayarannya sudah diverifikasi atau selesai tidak dapat dibatalkan.",
      },
      { status: 400 }
    );
  }

  // Enforce strict rule: Unpaid orders CANNOT be marked Selesai or shipped
  if (
    nextOrderStatus &&
    ["Diproses", "Siap Dikirim", "Dalam Pengiriman", "Selesai"].includes(nextOrderStatus) &&
    order.payment_status !== "Berhasil"
  ) {
    return NextResponse.json(
      {
        error:
          "Pesanan yang belum diverifikasi pembayarannya tidak dapat diproses atau diselesaikan.",
      },
      { status: 400 }
    );
  }

  const resolvedShippingStatus =
    nextShippingStatus ||
    (nextOrderStatus ? ORDER_TO_SHIPPING_MAP[nextOrderStatus] : undefined) ||
    order.shipping_status;

  let resolvedOrderStatus = nextOrderStatus || order.order_status;
  if (nextShippingStatus === "Pesanan diterima") {
    if (order.payment_status !== "Berhasil") {
      return NextResponse.json(
        { error: "Pesanan belum dibayar tidak boleh diselesaikan" },
        { status: 400 }
      );
    }
    resolvedOrderStatus = "Selesai";
  } else if (nextShippingStatus === "Dalam pengiriman") {
    resolvedOrderStatus = "Dalam Pengiriman";
  } else if (nextShippingStatus === "Siap dikirim") {
    resolvedOrderStatus = "Siap Dikirim";
  } else if (nextShippingStatus === "Pesanan diproses") {
    resolvedOrderStatus = "Diproses";
  }

  const isAdminCancelling = resolvedOrderStatus === "Dibatalkan";

  const { error: updateOrderErr } = await supabase
    .from("orders")
    .update({
      order_status: resolvedOrderStatus,
      shipping_status: resolvedShippingStatus,
      ...(isAdminCancelling ? { payment_status: "Ditolak" } : {}),
    })
    .eq("id", id);

  if (updateOrderErr) {
    return NextResponse.json({ error: updateOrderErr.message }, { status: 500 });
  }

  if (isAdminCancelling) {
    await supabase
      .from("payments")
      .update({
        payment_status: "Ditolak",
        rejection_reason: "Pesanan dibatalkan oleh admin",
      })
      .eq("order_id", id);
  }

  // Update shipment
  const { data: existingShipment } = await supabase
    .from("shipments")
    .select("*")
    .eq("order_id", id)
    .maybeSingle();

  const currentHistory = Array.isArray(existingShipment?.status_history)
    ? existingShipment.status_history
    : [];

  const statusChanged =
    isAdminCancelling || resolvedShippingStatus !== existingShipment?.shipping_status;
  const updatedHistory = statusChanged
    ? [
        ...currentHistory,
        {
          status: resolvedShippingStatus,
          timestamp: new Date().toISOString(),
          note: isAdminCancelling
            ? "Pesanan dibatalkan oleh admin"
            : courier || trackingNumber
              ? `Diperbarui admin${courier ? ` (${courier}` : ""}${
                  trackingNumber ? ` - Resi: ${trackingNumber})` : courier ? ")" : ""
                }`
              : "Status pengiriman diperbarui oleh admin",
        },
      ]
    : currentHistory;

  await supabase
    .from("shipments")
    .update({
      ...(courier !== undefined ? { courier } : {}),
      ...(trackingNumber !== undefined ? { tracking_number: trackingNumber } : {}),
      shipping_status: resolvedShippingStatus,
      status_history: updatedHistory,
      ...(resolvedShippingStatus === "Dalam pengiriman" && !existingShipment?.shipped_at
        ? { shipped_at: new Date().toISOString() }
        : {}),
      ...(resolvedShippingStatus === "Pesanan diterima"
        ? { received_at: new Date().toISOString() }
        : {}),
      updated_at: new Date().toISOString(),
    })
    .eq("order_id", id);

  return NextResponse.json({
    success: true,
    order_status: resolvedOrderStatus,
    shipping_status: resolvedShippingStatus,
  });
}
