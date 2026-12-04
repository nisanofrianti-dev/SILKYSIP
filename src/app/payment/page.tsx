import Link from "next/link";
import { QrCode, ArrowRight } from "lucide-react";
import { CustomerShell } from "@/components/CustomerShell";
import { requireCustomer } from "@/lib/supabase/auth";
import { getStoreSettings, getUserCartCount } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime, formatRupiah, getOrderStatusColor, getPaymentStatusColor } from "@/lib/utils";
import type { Order } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function PaymentListPage() {
  const session = await requireCustomer("/payment");
  const [settings, cartCount, supabase] = await Promise.all([
    getStoreSettings(),
    getUserCartCount(session.userId),
    createClient(),
  ]);

  let orders: Order[] = [];
  if (supabase) {
    const { data } = await supabase
      .from("orders")
      .select("*")
      .eq("user_id", session.userId)
      .order("created_at", { ascending: false });
    orders = (data as Order[]) ?? [];
  }

  return (
    <CustomerShell profile={session.profile} settings={settings} cartCount={cartCount}>
      <div className="space-y-6">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-brand-caramel">
            Pembayaran QRIS
          </span>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-brand-coffee">
            Daftar Tagihan &amp; Status Pembayaran
          </h1>
        </div>

        {orders.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 border border-brand-latte/70 text-center space-y-3">
            <QrCode className="w-10 h-10 mx-auto text-brand-caramel" />
            <h2 className="font-serif text-xl font-bold text-brand-coffee">
              Belum Ada Tagihan Pembayaran
            </h2>
            <p className="text-xs text-brand-coffeeMuted">
              Buat pesanan dari keranjang belanja untuk melakukan pembayaran QRIS.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {orders.map((order) => {
              const isCancelled = order.order_status === "Dibatalkan";
              return (
                <Link
                  key={order.id}
                  href={`/payment/${order.id}`}
                  className={`bg-white rounded-3xl p-5 border shadow-soft transition-all flex items-center justify-between gap-4 ${
                    isCancelled
                      ? "border-rose-200/80 opacity-85 hover:border-rose-300"
                      : "border-brand-latte/70 hover:border-brand-caramel"
                  }`}
                >
                  <div className="space-y-1.5">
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
                    <p className="text-sm font-bold text-brand-caramelDark">
                      {formatRupiah(order.total)}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-2">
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
                        className={`px-3 py-1 rounded-full text-[11px] font-bold border ${getPaymentStatusColor(
                          order.payment_status
                        )}`}
                      >
                        {order.payment_status}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-brand-coffee">
                      <span>{isCancelled ? "Lihat Detail" : "Buka QRIS"}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-brand-caramel" />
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
