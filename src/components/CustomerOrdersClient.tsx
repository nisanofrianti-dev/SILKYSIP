"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  ClipboardList,
  QrCode,
  Truck,
  ArrowRight,
  XCircle,
  Loader2,
  AlertTriangle,
} from "lucide-react";
import type { Order, StoreSettings } from "@/types/database";
import {
  cn,
  formatDateTime,
  formatRupiah,
  getOrderStatusColor,
  getPaymentStatusColor,
} from "@/lib/utils";
import { WhatsAppButton } from "./WhatsAppButton";
import { useToast } from "./ToastProvider";

const CANCELLABLE_STATUSES = [
  "Pesanan Dibuat",
  "Menunggu Pembayaran",
  "Verifikasi Pembayaran",
];

interface CustomerOrdersClientProps {
  initialOrders: Order[];
  settings: StoreSettings;
}

export function CustomerOrdersClient({
  initialOrders,
  settings,
}: CustomerOrdersClientProps) {
  const router = useRouter();
  const toast = useToast();

  const [orders, setOrders] = useState<Order[]>(initialOrders);
  const [filter, setFilter] = useState<"all" | "active" | "completed" | "cancelled">(
    "all"
  );
  const [cancelTarget, setCancelTarget] = useState<Order | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelling, setCancelling] = useState(false);

  const filteredOrders = useMemo(() => {
    if (filter === "active") {
      return orders.filter(
        (o) => !["Selesai", "Dibatalkan"].includes(o.order_status)
      );
    }
    if (filter === "completed") {
      return orders.filter((o) => o.order_status === "Selesai");
    }
    if (filter === "cancelled") {
      return orders.filter((o) => o.order_status === "Dibatalkan");
    }
    return orders;
  }, [orders, filter]);

  function canCancel(order: Order): boolean {
    return (
      order.payment_status !== "Berhasil" &&
      CANCELLABLE_STATUSES.includes(order.order_status)
    );
  }

  async function handleConfirmCancel(e: React.FormEvent) {
    e.preventDefault();
    if (!cancelTarget || cancelling) return;

    setCancelling(true);
    try {
      const res = await fetch(`/api/orders/${cancelTarget.id}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: cancelReason.trim() }),
      });
      const data = await res.json().catch(() => null);

      if (!res.ok) {
        toast.error(
          "Gagal Membatalkan Pesanan",
          data?.error || "Terjadi kesalahan saat membatalkan pesanan."
        );
        return;
      }

      setOrders((prev) =>
        prev.map((o) =>
          o.id === cancelTarget.id
            ? {
                ...o,
                order_status: "Dibatalkan",
                payment_status: "Ditolak",
                notes: data?.notes ?? o.notes,
              }
            : o
        )
      );
      toast.success(
        "Pesanan Dibatalkan",
        `${cancelTarget.order_number} berhasil dibatalkan.`
      );
      setCancelTarget(null);
      setCancelReason("");
      router.refresh();
    } catch {
      toast.error("Koneksi Gagal", "Tidak dapat membatalkan pesanan saat ini.");
    } finally {
      setCancelling(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-brand-caramel">
            Pemesanan Saya
          </span>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-brand-coffee">
            Riwayat &amp; Status Pesanan
          </h1>
        </div>
        <Link
          href="/catalog"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-brand-coffee text-white text-xs font-bold hover:bg-brand-coffeeLight self-start sm:self-auto"
        >
          <span>Pesan Lagi</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {orders.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              ["all", `Semua (${orders.length})`],
              [
                "active",
                `Aktif (${
                  orders.filter(
                    (o) => !["Selesai", "Dibatalkan"].includes(o.order_status)
                  ).length
                })`,
              ],
              [
                "completed",
                `Selesai (${
                  orders.filter((o) => o.order_status === "Selesai").length
                })`,
              ],
              [
                "cancelled",
                `Dibatalkan (${
                  orders.filter((o) => o.order_status === "Dibatalkan").length
                })`,
              ],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={cn(
                "px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer",
                filter === key
                  ? "bg-brand-coffee text-white shadow-xs"
                  : "bg-white border border-brand-latte text-brand-coffeeMuted hover:border-brand-caramel hover:text-brand-coffee"
              )}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {orders.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 border border-brand-latte/70 text-center space-y-3">
          <ClipboardList className="w-10 h-10 mx-auto text-brand-caramel" />
          <h2 className="font-serif text-xl font-bold text-brand-coffee">
            Belum Ada Pesanan
          </h2>
          <p className="text-xs text-brand-coffeeMuted">
            Anda belum membuat pesanan apapun. Mulai pilih menu favorit di katalog.
          </p>
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="bg-white rounded-3xl p-10 border border-brand-latte/70 text-center space-y-2">
          <p className="font-serif text-lg font-bold text-brand-coffee">
            Tidak ada pesanan pada filter ini
          </p>
          <button
            type="button"
            onClick={() => setFilter("all")}
            className="text-xs font-bold text-brand-caramelDark hover:underline cursor-pointer"
          >
            Tampilkan Semua Pesanan
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order) => {
            const isCancelled = order.order_status === "Dibatalkan";
            const cancellable = canCancel(order);

            return (
              <div
                key={order.id}
                className={cn(
                  "bg-white rounded-3xl p-5 sm:p-6 border shadow-soft space-y-4",
                  isCancelled ? "border-rose-200/80 opacity-90" : "border-brand-latte/70"
                )}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-brand-latte/50">
                  <div>
                    <p
                      className={cn(
                        "font-serif text-lg font-bold",
                        isCancelled
                          ? "line-through text-brand-coffeeMuted"
                          : "text-brand-coffee"
                      )}
                    >
                      {order.order_number}
                    </p>
                    <p className="text-xs text-brand-coffeeMuted">
                      {formatDateTime(order.created_at)} • Penerima: {order.recipient_name}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {!isCancelled && (
                      <span
                        className={`px-3 py-1 rounded-full text-[11px] font-bold border ${getPaymentStatusColor(
                          order.payment_status
                        )}`}
                      >
                        Bayar: {order.payment_status}
                      </span>
                    )}
                    <span
                      className={`px-3 py-1 rounded-full text-[11px] font-bold border ${getOrderStatusColor(
                        order.order_status
                      )}`}
                    >
                      {isCancelled ? "Dibatalkan" : `Order: ${order.order_status}`}
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5 text-xs">
                  {(order.order_items ?? []).map((item) => (
                    <div key={item.id} className="flex justify-between text-brand-coffeeMuted">
                      <span>
                        {item.quantity}x {item.product_name}
                      </span>
                      <span className="font-semibold text-brand-coffee">
                        {formatRupiah(item.subtotal)}
                      </span>
                    </div>
                  ))}
                  <div className="flex justify-between text-xs text-brand-coffeeMuted pt-1">
                    <span>Ongkos Kirim</span>
                    <span>
                      {order.shipping_cost === 0
                        ? "Gratis"
                        : formatRupiah(order.shipping_cost)}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm font-bold text-brand-coffee pt-2 border-t border-brand-latte/40">
                    <span>Total Pembayaran</span>
                    <span className="text-brand-caramelDark">
                      {formatRupiah(order.total)}
                    </span>
                  </div>
                </div>

                {isCancelled && order.notes && (
                  <p className="text-[11px] text-rose-700 bg-rose-50 border border-rose-200/80 rounded-2xl px-3.5 py-2">
                    {order.notes}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-2.5 pt-2">
                  {!isCancelled && (
                    <Link
                      href={`/payment/${order.id}`}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-brand-coffee text-white text-xs font-bold hover:bg-brand-coffeeLight"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      <span>Pembayaran QRIS</span>
                    </Link>
                  )}
                  <Link
                    href={`/shipping/${order.id}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-brand-ivory border border-brand-latte text-brand-coffee text-xs font-bold hover:border-brand-caramel"
                  >
                    <Truck className="w-3.5 h-3.5 text-brand-caramel" />
                    <span>Lacak Pengiriman</span>
                  </Link>
                  <WhatsAppButton
                    whatsappNumber={settings.whatsapp_number}
                    message={`Halo Admin ${settings.store_name}, saya ingin menanyakan pesanan dengan nomor ${order.order_number} (Total ${formatRupiah(order.total)}).`}
                    label="Hubungi Admin"
                    variant="outline"
                    className="px-4 py-2"
                  />
                  {cancellable && (
                    <button
                      type="button"
                      onClick={() => {
                        setCancelTarget(order);
                        setCancelReason("");
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold hover:bg-rose-100 transition-colors cursor-pointer sm:ml-auto"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Batalkan Pesanan</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Cancel Confirmation Modal */}
      {cancelTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => !cancelling && setCancelTarget(null)}
        >
          <form
            onSubmit={handleConfirmCancel}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl border border-brand-latte space-y-4"
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-serif text-lg font-bold text-brand-coffee">
                  Batalkan Pesanan {cancelTarget.order_number}?
                </h2>
                <p className="text-xs text-brand-coffeeMuted mt-1 leading-relaxed">
                  Pesanan yang sudah dibatalkan tidak dapat diaktifkan kembali. Anda dapat memesan ulang kapan saja dari katalog.
                </p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-brand-coffee mb-1.5">
                Alasan Pembatalan (Opsional)
              </label>
              <textarea
                rows={3}
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Contoh: Ingin mengubah menu / salah alamat pengiriman..."
                className="w-full rounded-2xl border border-brand-latte bg-brand-cream/50 p-3 text-xs text-brand-coffee focus:outline-none focus:border-brand-caramel"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={cancelling}
                onClick={() => setCancelTarget(null)}
                className="px-4 py-2.5 rounded-full border border-brand-latte text-xs font-bold text-brand-coffee hover:bg-brand-ivory cursor-pointer disabled:opacity-50"
              >
                Kembali
              </button>
              <button
                type="submit"
                disabled={cancelling}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-rose-700 text-white text-xs font-bold hover:bg-rose-800 cursor-pointer disabled:opacity-60"
              >
                {cancelling ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <XCircle className="w-3.5 h-3.5" />
                )}
                <span>{cancelling ? "Membatalkan..." : "Ya, Batalkan"}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
