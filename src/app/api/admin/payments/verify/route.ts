import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { sanitizeText } from "@/lib/utils";

async function fallbackVerifyWithAdminClient(
  adminId: string,
  orderId: string,
  action: "approve" | "reject",
  rejectionReason: string
) {
  const adminClient = createAdminClient();
  if (!adminClient) {
    return {
      error:
        "Fungsi RPC verify_order_payment perlu diperbarui di Supabase SQL Editor (atau lengkapi SUPABASE_SECRET_KEY).",
      status: 500,
    };
  }

  const { data: order, error: orderErr } = await adminClient
    .from("orders")
    .select("*")
    .eq("id", orderId)
    .single();

  if (orderErr || !order) {
    return { error: "Pesanan tidak ditemukan", status: 404 };
  }

  if (order.order_status === "Dibatalkan") {
    return {
      error: "Pesanan yang sudah dibatalkan tidak dapat diverifikasi.",
      status: 400,
    };
  }

  if (action === "approve") {
    if (order.payment_status === "Berhasil") {
      return { error: "Pembayaran sudah diverifikasi sebelumnya", status: 400 };
    }

    if (!order.stock_deducted) {
      const { data: items, error: itemsErr } = await adminClient
        .from("order_items")
        .select("product_id, product_name, quantity")
        .eq("order_id", orderId);

      if (itemsErr) {
        return { error: itemsErr.message, status: 500 };
      }

      const productUpdates: Array<{
        productId: string;
        productName: string;
        qty: number;
        currentStock: number;
      }> = [];

      for (const item of items ?? []) {
        if (!item.product_id) continue;
        const { data: product, error: prodErr } = await adminClient
          .from("products")
          .select("id, stock")
          .eq("id", item.product_id)
          .single();

        if (prodErr || !product) {
          return {
            error: `Produk "${item.product_name}" tidak ditemukan di katalog`,
            status: 400,
          };
        }

        if (product.stock < item.quantity) {
          return {
            error: `Stok produk "${item.product_name}" tidak mencukupi untuk konfirmasi (tersisa ${product.stock}, diminta ${item.quantity})`,
            status: 400,
          };
        }

        productUpdates.push({
          productId: item.product_id,
          productName: item.product_name,
          qty: item.quantity,
          currentStock: product.stock,
        });
      }

      for (const upd of productUpdates) {
        await adminClient
          .from("products")
          .update({ stock: upd.currentStock - upd.qty })
          .eq("id", upd.productId);

        await adminClient.from("stock_movements").insert({
          product_id: upd.productId,
          admin_id: adminId,
          movement_type: "sale",
          quantity: -upd.qty,
          description: `Pengurangan stok otomatis dari pesanan ${order.order_number}`,
        });
      }
    }

    await adminClient
      .from("orders")
      .update({
        payment_status: "Berhasil",
        order_status: "Diproses",
        shipping_status: "Pesanan diproses",
        stock_deducted: true,
      })
      .eq("id", orderId);

    await adminClient
      .from("payments")
      .update({
        payment_status: "Berhasil",
        rejection_reason: "",
        verified_by: adminId,
        verified_at: new Date().toISOString(),
      })
      .eq("order_id", orderId);

    const { data: shipment } = await adminClient
      .from("shipments")
      .select("status_history")
      .eq("order_id", orderId)
      .maybeSingle();

    const history = Array.isArray(shipment?.status_history)
      ? shipment.status_history
      : [];

    await adminClient
      .from("shipments")
      .update({
        shipping_status: "Pesanan diproses",
        status_history: [
          ...history,
          {
            status: "Pesanan diproses",
            timestamp: new Date().toISOString(),
            note: "Pembayaran diverifikasi oleh admin, pesanan sedang disiapkan",
          },
        ],
        updated_at: new Date().toISOString(),
      })
      .eq("order_id", orderId);
  } else {
    await adminClient
      .from("orders")
      .update({
        payment_status: "Ditolak",
        order_status: "Menunggu Pembayaran",
      })
      .eq("id", orderId);

    await adminClient
      .from("payments")
      .update({
        payment_status: "Ditolak",
        rejection_reason:
          rejectionReason || "Bukti pembayaran tidak valid",
        verified_by: adminId,
        verified_at: new Date().toISOString(),
      })
      .eq("order_id", orderId);
  }

  return { result: { success: true, order_id: orderId, action }, status: 200 };
}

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
    return NextResponse.json(
      { error: "Sesi admin Anda telah berakhir. Silakan login ulang." },
      { status: 401 }
    );
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (!profile || profile.role !== "admin") {
    return NextResponse.json({ error: "Forbidden: hanya admin" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const orderId = typeof body?.orderId === "string" ? body.orderId : "";
  const action =
    body?.action === "approve"
      ? "approve"
      : body?.action === "reject"
        ? "reject"
        : "";
  const rejectionReason = sanitizeText(String(body?.rejectionReason ?? ""), 300);

  if (!orderId || !action) {
    return NextResponse.json({ error: "Parameter tidak valid" }, { status: 400 });
  }

  const { data, error } = await supabase.rpc("verify_order_payment", {
    p_order_id: orderId,
    p_action: action,
    p_rejection_reason: rejectionReason,
  });

  if (error) {
    const isOuterJoinBug =
      error.message.toLowerCase().includes("outer join") ||
      error.message.toLowerCase().includes("nullable side");

    if (isOuterJoinBug) {
      const fb = await fallbackVerifyWithAdminClient(
        user.id,
        orderId,
        action,
        rejectionReason
      );
      if (fb.error) {
        return NextResponse.json({ error: fb.error }, { status: fb.status });
      }
      return NextResponse.json({ success: true, result: fb.result });
    }

    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ success: true, result: data });
}
