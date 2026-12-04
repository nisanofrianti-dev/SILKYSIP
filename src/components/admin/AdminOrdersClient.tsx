"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Eye, Search, X, Loader2 } from "lucide-react";
import type { Order, OrderStatus } from "@/types/database";
import {
  ORDER_STATUS_FLOW,
  formatDateTime,
  formatRupiah,
  getOrderStatusColor,
  getPaymentStatusColor,
} from "@/lib/utils";
import { useToast } from "@/components/ToastProvider";

const PAGE_SIZE = 10;

export function AdminOrdersClient({ initialOrders }: { initialOrders: Order[] }) {
  const router = useRouter();
  const toast = useToast();

  const [orders, setOrders] = useState<Order[]>(initialOrders);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [page, setPage] = useState(1);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      const matchStatus = statusFilter === "all" || o.order_status === statusFilter;
      const matchQuery =
        !q ||
        o.order_number.toLowerCase().includes(q) ||
        o.recipient_name.toLowerCase().includes(q) ||
        o.phone.toLowerCase().includes(q);
      return matchStatus && matchQuery;
    });
  }, [orders, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  async function updateOrderStatus(order: Order, nextStatus: OrderStatus) {
    if (
      ["Diproses", "Siap Dikirim", "Dalam Pengiriman", "Selesai"].includes(nextStatus) &&
      order.payment_status !== "Berhasil"
    ) {
      toast.error(
        "Pembayaran Belum Terverifikasi",
        "Verifikasi pembayaran terlebih dahulu di menu Pembayaran sebelum memproses atau menyelesaikan pesanan."
      );
      return;
    }

    setUpdatingId(order.id);
    try {
      const res = await fetch(`/api/admin/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderStatus: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error("Gagal memperbarui status", data.error || "Terjadi kesalahan");
        return;
      }

      setOrders((prev) =>
        prev.map((o) =>
          o.id === order.id
            ? {
                ...o,
                order_status: data.order_status,
                shipping_status: data.shipping_status,
              }
            : o
        )
      );
      if (selectedOrder?.id === order.id) {
        setSelectedOrder({
          ...selectedOrder,
          order_status: data.order_status,
          shipping_status: data.shipping_status,
        });
      }
      toast.success("Status pesanan diperbarui");
      router.refresh();
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <span className="text-[11px] font-bold uppercase tracking-wider text-brand-caramel">
          Manajemen Transaksi
        </span>
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-brand-coffee">
          Kelola Pemesanan
        </h1>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-3xl p-4 border border-brand-latte/70 shadow-soft flex flex-col sm:flex-row gap-3 justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-brand-coffeeMuted absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Cari nomor pesanan, nama pelanggan, atau HP..."
            className="w-full rounded-2xl border border-brand-latte bg-brand-cream/50 pl-10 pr-4 py-2 text-xs focus:outline-none focus:border-brand-caramel"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-2xl border border-brand-latte bg-brand-cream/50 px-4 py-2 text-xs font-semibold text-brand-coffee"
        >
          <option value="all">Semua Status</option>
          {ORDER_STATUS_FLOW.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
          <option value="Dibatalkan">Dibatalkan</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-3xl border border-brand-latte/70 shadow-soft overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-brand-ivory text-[11px] uppercase tracking-wider text-brand-coffeeMuted border-b border-brand-latte">
                <th className="py-3.5 px-4 font-bold">Nomor Pesanan</th>
                <th className="py-3.5 px-4 font-bold">Pelanggan</th>
                <th className="py-3.5 px-4 font-bold">Tanggal</th>
                <th className="py-3.5 px-4 font-bold">Total</th>
                <th className="py-3.5 px-4 font-bold">Pembayaran</th>
                <th className="py-3.5 px-4 font-bold">Status Pesanan</th>
                <th className="py-3.5 px-4 font-bold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-latte/50">
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-brand-coffeeMuted">
                    Tidak ada pesanan ditemukan.
                  </td>
                </tr>
              ) : (
                paginated.map((o) => (
                  <tr key={o.id} className="hover:bg-brand-cream/40">
                    <td className="py-3.5 px-4 font-bold text-brand-coffee">
                      {o.order_number}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-brand-coffee">{o.recipient_name}</p>
                      <p className="text-[11px] text-brand-coffeeMuted">{o.phone}</p>
                    </td>
                    <td className="py-3.5 px-4 text-brand-coffeeMuted">
                      {formatDateTime(o.created_at)}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-brand-caramelDark">
                      {formatRupiah(o.total)}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${getPaymentStatusColor(
                          o.payment_status
                        )}`}
                      >
                        {o.payment_status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${getOrderStatusColor(
                          o.order_status
                        )}`}
                      >
                        {o.order_status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setSelectedOrder(o)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-brand-ivory text-brand-coffee font-bold hover:bg-brand-latte cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Detail</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-4 py-3 border-t border-brand-latte/50 flex items-center justify-between text-xs">
            <span className="text-brand-coffeeMuted">
              Halaman {page} dari {totalPages}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="px-3 py-1 rounded-full border border-brand-latte disabled:opacity-40 cursor-pointer"
              >
                Sebelumnya
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1 rounded-full border border-brand-latte disabled:opacity-40 cursor-pointer"
              >
                Berikutnya
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Detail Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="font-serif text-xl font-bold text-brand-coffee">
                  Detail {selectedOrder.order_number}
                </h2>
                <p className="text-xs text-brand-coffeeMuted">
                  {formatDateTime(selectedOrder.created_at)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="p-2 rounded-xl bg-brand-ivory text-brand-coffee cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl bg-brand-cream/70 p-4 space-y-1 text-xs">
              <p>
                <strong>Penerima:</strong> {selectedOrder.recipient_name} (
                {selectedOrder.phone})
              </p>
              <p>
                <strong>Alamat:</strong> {selectedOrder.shipping_address}
              </p>
              {selectedOrder.notes && (
                <p>
                  <strong>Catatan:</strong> {selectedOrder.notes}
                </p>
              )}
            </div>

            <div className="space-y-2 text-xs">
              <p className="font-bold text-brand-coffee">Item Pesanan:</p>
              {(selectedOrder.order_items ?? []).map((it) => (
                <div
                  key={it.id}
                  className="flex justify-between py-1.5 border-b border-brand-latte/40"
                >
                  <span>
                    {it.quantity}x {it.product_name}
                  </span>
                  <span className="font-bold">{formatRupiah(it.subtotal)}</span>
                </div>
              ))}
              <div className="flex justify-between pt-1">
                <span>Ongkos Kirim</span>
                <span>{formatRupiah(selectedOrder.shipping_cost)}</span>
              </div>
              <div className="flex justify-between text-sm font-bold text-brand-caramelDark pt-1">
                <span>Total</span>
                <span>{formatRupiah(selectedOrder.total)}</span>
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-brand-latte/50">
              <p className="text-xs font-bold text-brand-coffee">
                Perbarui Status Pesanan:
              </p>
              <div className="flex flex-wrap gap-2">
                {["Diproses", "Siap Dikirim", "Dalam Pengiriman", "Selesai"].map(
                  (st) => {
                    const statusVal = st as OrderStatus;
                    const disabled =
                      updatingId === selectedOrder.id ||
                      selectedOrder.payment_status !== "Berhasil" ||
                      selectedOrder.order_status === "Dibatalkan";
                    return (
                      <button
                        key={st}
                        type="button"
                        disabled={disabled}
                        onClick={() => updateOrderStatus(selectedOrder, statusVal)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold bg-brand-coffee text-white hover:bg-brand-coffeeLight disabled:opacity-40 cursor-pointer"
                      >
                        {updatingId === selectedOrder.id && (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        )}
                        <span>{st}</span>
                      </button>
                    );
                  }
                )}
                {selectedOrder.payment_status !== "Berhasil" &&
                  selectedOrder.order_status !== "Dibatalkan" &&
                  selectedOrder.order_status !== "Selesai" && (
                    <button
                      type="button"
                      disabled={updatingId === selectedOrder.id}
                      onClick={() => updateOrderStatus(selectedOrder, "Dibatalkan")}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100 disabled:opacity-40 cursor-pointer"
                    >
                      {updatingId === selectedOrder.id && (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      )}
                      <span>Batalkan Pesanan</span>
                    </button>
                  )}
              </div>
              {selectedOrder.payment_status !== "Berhasil" && (
                <p className="text-[11px] text-amber-800">
                  Pesanan harus diverifikasi pembayarannya terlebih dahulu di menu Pembayaran sebelum diproses atau diselesaikan.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
