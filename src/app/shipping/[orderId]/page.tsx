import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, Clock, MapPin, Package, Truck } from "lucide-react";
import { CustomerShell } from "@/components/CustomerShell";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { requireCustomer } from "@/lib/supabase/auth";
import { getStoreSettings, getUserCartCount } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import {
  SHIPPING_STATUS_FLOW,
  cn,
  formatDateTime,
  formatRupiah,
  getOrderStatusColor,
  getShippingStatusColor,
} from "@/lib/utils";
import type { Order, Shipment } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function ShippingDetailPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const { orderId } = await params;
  const session = await requireCustomer(`/shipping/${orderId}`);
  const [settings, cartCount, supabase] = await Promise.all([
    getStoreSettings(),
    getUserCartCount(session.userId),
    createClient(),
  ]);

  if (!supabase) notFound();

  const [{ data: orderData }, { data: shipmentData }] = await Promise.all([
    supabase
      .from("orders")
      .select("*, order_items(*)")
      .eq("id", orderId)
      .eq("user_id", session.userId)
      .single(),
    supabase.from("shipments").select("*").eq("order_id", orderId).maybeSingle(),
  ]);

  if (!orderData) notFound();

  const order = orderData as Order;
  const shipment = shipmentData as Shipment | null;
  const isCancelled = order.order_status === "Dibatalkan";
  const currentStepIndex = SHIPPING_STATUS_FLOW.indexOf(order.shipping_status);
  const history = Array.isArray(shipment?.status_history) ? shipment.status_history : [];

  return (
    <CustomerShell profile={session.profile} settings={settings} cartCount={cartCount}>
      <div className="space-y-6">
        <Link
          href="/shipping"
          className="inline-flex items-center gap-2 text-xs font-bold text-brand-coffeeMuted hover:text-brand-coffee"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Daftar Pengiriman</span>
        </Link>

        {/* Header */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-brand-latte/70 shadow-soft space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-brand-caramel">
                Pelacakan Pengiriman
              </span>
              <h1 className="font-serif text-2xl font-bold text-brand-coffee">
                {order.order_number}
              </h1>
              <p className="text-xs text-brand-coffeeMuted">
                Tanggal Pemesanan: {formatDateTime(order.created_at)}
              </p>
            </div>
            {isCancelled ? (
              <span
                className={`px-4 py-1.5 rounded-full text-xs font-bold border self-start ${getOrderStatusColor(
                  order.order_status
                )}`}
              >
                Dibatalkan
              </span>
            ) : (
              <span
                className={`px-4 py-1.5 rounded-full text-xs font-bold border self-start ${getShippingStatusColor(
                  order.shipping_status
                )}`}
              >
                {order.shipping_status}
              </span>
            )}
          </div>

          {/* 5-Step Progress Timeline */}
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 pt-2">
            {SHIPPING_STATUS_FLOW.map((step, idx) => {
              const reached = idx <= currentStepIndex;
              return (
                <div
                  key={step}
                  className={cn(
                    "rounded-2xl p-3.5 border transition-all flex sm:flex-col items-center sm:items-start gap-2.5",
                    reached
                      ? "bg-brand-ivory border-brand-caramel text-brand-coffee"
                      : "bg-brand-cream/40 border-brand-latte/60 text-brand-coffeeMuted"
                  )}
                >
                  <div
                    className={cn(
                      "w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0",
                      reached
                        ? "bg-brand-caramel text-white"
                        : "bg-brand-latte/60 text-brand-coffeeMuted"
                    )}
                  >
                    {reached ? <CheckCircle2 className="w-4 h-4" /> : idx + 1}
                  </div>
                  <span className="text-xs font-bold leading-snug">{step}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Recipient & Items */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white rounded-3xl p-6 border border-brand-latte/70 shadow-soft space-y-4">
              <h2 className="font-serif text-lg font-bold text-brand-coffee flex items-center gap-2">
                <MapPin className="w-4 h-4 text-brand-caramel" />
                <span>Informasi Penerima &amp; Kurir</span>
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <p className="text-brand-coffeeMuted">Penerima</p>
                  <p className="font-bold text-brand-coffee mt-0.5">{order.recipient_name}</p>
                  <p className="text-brand-coffeeMuted">{order.phone}</p>
                </div>
                <div>
                  <p className="text-brand-coffeeMuted">Kurir &amp; Nomor Resi</p>
                  <p className="font-bold text-brand-coffee mt-0.5">
                    {shipment?.courier || "Pengiriman Internal / Menunggu Kurir"}
                  </p>
                  <p className="text-brand-caramelDark font-semibold">
                    {shipment?.tracking_number
                      ? `Resi: ${shipment.tracking_number}`
                      : "Resi belum tersedia"}
                  </p>
                </div>
              </div>
              <div className="pt-3 border-t border-brand-latte/50 text-xs">
                <p className="text-brand-coffeeMuted mb-1">Alamat Pengiriman</p>
                <p className="font-medium text-brand-coffee leading-relaxed">
                  {order.shipping_address}
                </p>
                {order.notes && (
                  <p className="text-brand-coffeeMuted italic mt-1">
                    Catatan: {order.notes}
                  </p>
                )}
              </div>
            </div>

            <div className="bg-white rounded-3xl p-6 border border-brand-latte/70 shadow-soft space-y-4">
              <h2 className="font-serif text-lg font-bold text-brand-coffee flex items-center gap-2">
                <Package className="w-4 h-4 text-brand-caramel" />
                <span>Produk yang Dipesan</span>
              </h2>
              <div className="space-y-2.5 text-xs">
                {(order.order_items ?? []).map((item) => (
                  <div
                    key={item.id}
                    className="flex justify-between py-2 border-b border-brand-latte/40 last:border-0"
                  >
                    <span className="font-semibold text-brand-coffee">
                      {item.quantity}x {item.product_name}
                    </span>
                    <span className="font-bold text-brand-caramelDark">
                      {formatRupiah(item.subtotal)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="pt-2 flex justify-between items-center text-sm font-bold text-brand-coffee">
                <span>Total Pesanan</span>
                <span>{formatRupiah(order.total)}</span>
              </div>
            </div>
          </div>

          {/* History Log */}
          <div className="lg:col-span-5 bg-white rounded-3xl p-6 border border-brand-latte/70 shadow-soft space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-lg font-bold text-brand-coffee flex items-center gap-2">
                <Truck className="w-4 h-4 text-brand-caramel" />
                <span>Riwayat Status</span>
              </h2>
              <Clock className="w-4 h-4 text-brand-coffeeMuted" />
            </div>

            {history.length === 0 ? (
              <p className="text-xs text-brand-coffeeMuted">
                Belum ada riwayat pembaruan pengiriman.
              </p>
            ) : (
              <div className="space-y-4">
                {[...history].reverse().map((entry, idx) => {
                  const isCancelEntry = Boolean(
                    entry.note?.toLowerCase().includes("dibatalkan")
                  );
                  return (
                    <div
                      key={idx}
                      className={cn(
                        "relative pl-5 border-l-2 space-y-0.5",
                        isCancelEntry ? "border-rose-400" : "border-brand-caramel/40"
                      )}
                    >
                      <span
                        className={cn(
                          "w-2.5 h-2.5 rounded-full absolute -left-[6px] top-1",
                          isCancelEntry ? "bg-rose-600" : "bg-brand-caramel"
                        )}
                      />
                      <p
                        className={cn(
                          "text-xs font-bold",
                          isCancelEntry ? "text-rose-700" : "text-brand-coffee"
                        )}
                      >
                        {isCancelEntry ? "Dibatalkan" : entry.status}
                      </p>
                      <p className="text-[11px] text-brand-coffeeMuted">
                        {formatDateTime(entry.timestamp)}
                      </p>
                      {entry.note && (
                        <p className="text-xs text-brand-coffeeMuted pt-0.5">
                          {entry.note}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <div className="pt-4 border-t border-brand-latte/50">
              <WhatsAppButton
                whatsappNumber={settings.whatsapp_number}
                message={`Halo Admin ${settings.store_name}, saya ingin menanyakan status pengiriman pesanan ${order.order_number}.`}
                label="Tanya Pengiriman via WhatsApp"
                className="w-full"
              />
            </div>
          </div>
        </div>
      </div>
    </CustomerShell>
  );
}
