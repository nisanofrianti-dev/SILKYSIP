"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Truck, Save, Loader2 } from "lucide-react";
import type { Order, Shipment, ShippingStatus } from "@/types/database";
import { SHIPPING_STATUS_FLOW, getShippingStatusColor } from "@/lib/utils";
import { useToast } from "@/components/ToastProvider";

interface OrderWithShipment extends Omit<Order, "shipments"> {
  shipments?: Shipment | Shipment[] | null;
}

export function AdminShippingClient({
  initialOrders,
}: {
  initialOrders: OrderWithShipment[];
}) {
  const router = useRouter();
  const toast = useToast();

  const [orders, setOrders] = useState<OrderWithShipment[]>(initialOrders);
  const [formMap, setFormMap] = useState<
    Record<
      string,
      { courier: string; trackingNumber: string; shippingStatus: ShippingStatus }
    >
  >(() => {
    const map: Record<
      string,
      { courier: string; trackingNumber: string; shippingStatus: ShippingStatus }
    > = {};
    for (const o of initialOrders) {
      const sh = Array.isArray(o.shipments) ? o.shipments[0] : o.shipments;
      map[o.id] = {
        courier: sh?.courier || "",
        trackingNumber: sh?.tracking_number || "",
        shippingStatus: o.shipping_status,
      };
    }
    return map;
  });
  const [savingId, setSavingId] = useState<string | null>(null);

  async function saveShipment(order: OrderWithShipment) {
    if (order.payment_status !== "Berhasil") {
      toast.error(
        "Pembayaran Belum Terverifikasi",
        "Hanya pesanan dengan pembayaran Berhasil yang dapat dikirim."
      );
      return;
    }

    const entry = formMap[order.id];
    if (!entry) return;

    setSavingId(order.id);
    try {
      const res = await fetch(`/api/admin/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courier: entry.courier,
          trackingNumber: entry.trackingNumber,
          shippingStatus: entry.shippingStatus,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error("Gagal memperbarui pengiriman", data.error || "Terjadi kesalahan");
        return;
      }

      setOrders((prev) =>
        prev.map((o) =>
          o.id === order.id
            ? {
                ...o,
                shipping_status: data.shipping_status,
                order_status: data.order_status,
              }
            : o
        )
      );
      toast.success("Status pengiriman & kurir disimpan");
      router.refresh();
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <span className="text-[11px] font-bold uppercase tracking-wider text-brand-caramel">
          Logistik &amp; Kurir
        </span>
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-brand-coffee">
          Kelola Pengiriman
        </h1>
      </div>

      {orders.length === 0 ? (
        <div className="bg-white rounded-3xl p-10 border border-brand-latte/70 text-center space-y-2">
          <Truck className="w-8 h-8 mx-auto text-brand-caramel" />
          <p className="text-xs text-brand-coffeeMuted">
            Belum ada pesanan siap kirim.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const state = formMap[order.id] ?? {
              courier: "",
              trackingNumber: "",
              shippingStatus: order.shipping_status,
            };

            return (
              <div
                key={order.id}
                className="bg-white rounded-3xl p-5 sm:p-6 border border-brand-latte/70 shadow-soft space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <p className="font-serif text-lg font-bold text-brand-coffee">
                      {order.order_number} — {order.recipient_name}
                    </p>
                    <p className="text-xs text-brand-coffeeMuted">
                      {order.shipping_address} ({order.phone})
                    </p>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-[11px] font-bold border self-start ${getShippingStatusColor(
                      order.shipping_status
                    )}`}
                  >
                    {order.shipping_status}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-brand-coffee mb-1">
                      Nama Kurir / Layanan
                    </label>
                    <input
                      type="text"
                      value={state.courier}
                      onChange={(e) =>
                        setFormMap((prev) => ({
                          ...prev,
                          [order.id]: { ...state, courier: e.target.value },
                        }))
                      }
                      placeholder="Kurir Internal / GoSend / JNE"
                      className="w-full rounded-2xl border border-brand-latte bg-brand-cream/50 px-3.5 py-2 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-brand-coffee mb-1">
                      Nomor Resi (Opsional)
                    </label>
                    <input
                      type="text"
                      value={state.trackingNumber}
                      onChange={(e) =>
                        setFormMap((prev) => ({
                          ...prev,
                          [order.id]: { ...state, trackingNumber: e.target.value },
                        }))
                      }
                      placeholder="Nomor resi pengiriman"
                      className="w-full rounded-2xl border border-brand-latte bg-brand-cream/50 px-3.5 py-2 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-brand-coffee mb-1">
                      Status Pengiriman
                    </label>
                    <select
                      value={state.shippingStatus}
                      onChange={(e) =>
                        setFormMap((prev) => ({
                          ...prev,
                          [order.id]: {
                            ...state,
                            shippingStatus: e.target.value as ShippingStatus,
                          },
                        }))
                      }
                      className="w-full rounded-2xl border border-brand-latte bg-brand-cream/50 px-3.5 py-2 text-xs font-semibold"
                    >
                      {SHIPPING_STATUS_FLOW.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={savingId === order.id}
                    onClick={() => saveShipment(order)}
                    className="inline-flex items-center gap-2 rounded-full bg-brand-coffee text-white px-5 py-2 text-xs font-bold hover:bg-brand-coffeeLight cursor-pointer disabled:opacity-60"
                  >
                    {savingId === order.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Save className="w-3.5 h-3.5" />
                    )}
                    <span>Simpan Pengiriman</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
