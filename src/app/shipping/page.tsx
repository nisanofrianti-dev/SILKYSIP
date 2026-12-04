import Link from "next/link";
import { Truck, ArrowRight, Package } from "lucide-react";
import { CustomerShell } from "@/components/CustomerShell";
import { requireCustomer } from "@/lib/supabase/auth";
import { getStoreSettings, getUserCartCount } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import {
  formatDateTime,
  formatRupiah,
  getOrderStatusColor,
  getShippingStatusColor,
} from "@/lib/utils";
import type { Order } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function ShippingListPage() {
  const session = await requireCustomer("/shipping");
  const [settings, cartCount, supabase] = await Promise.all([
    getStoreSettings(),
    getUserCartCount(session.userId),
    createClient(),
  ]);

  let orders: Order[] = [];
  if (supabase) {
    const { data } = await supabase
      .from("orders")
      .select("*, shipments(*)")
      .eq("user_id", session.userId)
      .order("created_at", { ascending: false });
    orders = (data as Order[]) ?? [];
  }

  return (
    <CustomerShell profile={session.profile} settings={settings} cartCount={cartCount}>
      <div className="space-y-6">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-brand-caramel">
            Pelacakan Pengiriman
          </span>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-brand-coffee">
            Status Pengiriman Pesanan
          </h1>
        </div>

        {orders.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 border border-brand-latte/70 text-center space-y-3">
            <Truck className="w-10 h-10 mx-auto text-brand-caramel" />
            <h2 className="font-serif text-xl font-bold text-brand-coffee">
              Belum Ada Pengiriman
            </h2>
            <p className="text-xs text-brand-coffeeMuted">
              Setelah memesan produk, Anda dapat memantau status pengiriman di halaman ini.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {orders.map((order) => {
              const shipment = Array.isArray(order.shipments)
                ? order.shipments[0]
                : order.shipments;
              const isCancelled = order.order_status === "Dibatalkan";
              return (
                <Link
                  key={order.id}
                  href={`/shipping/${order.id}`}
                  className={`bg-white rounded-3xl p-5 border shadow-soft transition-all space-y-3 ${
                    isCancelled
                      ? "border-rose-200/80 opacity-85 hover:border-rose-300"
                      : "border-brand-latte/70 hover:border-brand-caramel"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p
                        className={`font-serif text-base font-bold ${
                          isCancelled
                            ? "line-through text-brand-coffeeMuted"
                            : "text-brand-coffee"
                        }`}
                      >
                        {order.order_number}
                      </p>
                      <p className="text-xs text-brand-coffeeMuted">
                        {formatDateTime(order.created_at)}
                      </p>
                    </div>
                    {isCancelled ? (
                      <span
                        className={`px-3 py-1 rounded-full text-[11px] font-bold border ${getOrderStatusColor(
                          order.order_status
                        )}`}
                      >
                        Dibatalkan
                      </span>
                    ) : (
                      <span
                        className={`px-3 py-1 rounded-full text-[11px] font-bold border ${getShippingStatusColor(
                          order.shipping_status
                        )}`}
                      >
                        {order.shipping_status}
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-brand-coffeeMuted line-clamp-2">
                    <strong className="text-brand-coffee">{order.recipient_name}:</strong>{" "}
                    {order.shipping_address}
                  </p>

                  <div className="flex items-center justify-between pt-2 border-t border-brand-latte/40 text-xs">
                    <span className="inline-flex items-center gap-1.5 text-brand-coffeeMuted">
                      <Package className="w-3.5 h-3.5 text-brand-caramel" />
                      {shipment?.courier
                        ? `${shipment.courier}${
                            shipment.tracking_number ? ` (${shipment.tracking_number})` : ""
                          }`
                        : `Total ${formatRupiah(order.total)}`}
                    </span>
                    <span className="font-bold text-brand-caramelDark inline-flex items-center gap-1">
                      <span>Lacak</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </CustomerShell>
  );
}
