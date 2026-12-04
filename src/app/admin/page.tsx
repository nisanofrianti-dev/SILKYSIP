import Link from "next/link";
import {
  Banknote,
  ShoppingBag,
  Clock,
  CheckCircle2,
  Package,
  AlertTriangle,
  Users,
  ArrowRight,
  Activity,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import {
  AdminDashboardCharts,
  type DailyChartPoint,
} from "@/components/admin/AdminDashboardCharts";
import { requireAdmin } from "@/lib/supabase/auth";
import { getStoreSettings } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import {
  formatDateShort,
  formatDateTime,
  formatRupiah,
  getOrderStatusColor,
  getPaymentStatusColor,
} from "@/lib/utils";
import type { Order, Product, StockMovement } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const session = await requireAdmin("/admin");
  const [settings, supabase] = await Promise.all([
    getStoreSettings(),
    createClient(),
  ]);

  let orders: Order[] = [];
  let products: Product[] = [];
  let customerCount = 0;
  let movements: StockMovement[] = [];

  if (supabase) {
    const [
      { data: orderRows },
      { data: productRows },
      { count: custCount },
      { data: movementRows },
    ] = await Promise.all([
      supabase
        .from("orders")
        .select("*, order_items(*)")
        .order("created_at", { ascending: false }),
      supabase.from("products").select("*").order("name", { ascending: true }),
      supabase
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .eq("role", "customer"),
      supabase
        .from("stock_movements")
        .select("*, product:products(id, name, stock)")
        .order("created_at", { ascending: false })
        .limit(6),
    ]);

    orders = (orderRows as Order[]) ?? [];
    products = (productRows as Product[]) ?? [];
    customerCount = custCount ?? 0;
    movements = (movementRows as StockMovement[]) ?? [];
  }

  const paidOrders = orders.filter((o) => o.payment_status === "Berhasil");
  const totalSales = paidOrders.reduce((sum, o) => sum + (o.total || 0), 0);
  const totalOrders = orders.length;
  const pendingOrders = orders.filter((o) =>
    ["Menunggu Pembayaran", "Menunggu Verifikasi"].includes(o.payment_status)
  ).length;
  const completedOrders = orders.filter((o) => o.order_status === "Selesai").length;
  const totalProducts = products.length;
  const lowStockProducts = products.filter((p) => p.stock <= p.minimum_stock);

  // Daily chart aggregation from real paid orders
  const dailyMap = new Map<string, { revenue: number; transactions: number }>();
  for (const order of [...paidOrders].reverse()) {
    const label = formatDateShort(order.created_at);
    const current = dailyMap.get(label) ?? { revenue: 0, transactions: 0 };
    current.revenue += order.total;
    current.transactions += 1;
    dailyMap.set(label, current);
  }
  const chartData: DailyChartPoint[] = Array.from(dailyMap.entries()).map(
    ([date, vals]) => ({
      date,
      revenue: vals.revenue,
      transactions: vals.transactions,
    })
  );

  // Best-selling products from real paid order items
  const bestSellerMap = new Map<string, { name: string; qty: number; revenue: number }>();
  for (const order of paidOrders) {
    for (const item of order.order_items ?? []) {
      const key = item.product_name;
      const cur = bestSellerMap.get(key) ?? { name: key, qty: 0, revenue: 0 };
      cur.qty += item.quantity;
      cur.revenue += item.subtotal;
      bestSellerMap.set(key, cur);
    }
  }
  const topProducts = Array.from(bestSellerMap.values())
    .sort((a, b) => b.qty - a.qty)
    .slice(0, 5);

  const kpis = [
    {
      label: "Total Penjualan",
      value: formatRupiah(totalSales),
      icon: Banknote,
      accent: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "Total Pesanan",
      value: String(totalOrders),
      icon: ShoppingBag,
      accent: "bg-brand-ivory text-brand-caramel",
    },
    {
      label: "Pesanan Menunggu",
      value: String(pendingOrders),
      icon: Clock,
      accent: "bg-amber-50 text-amber-700",
    },
    {
      label: "Pesanan Selesai",
      value: String(completedOrders),
      icon: CheckCircle2,
      accent: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "Total Produk",
      value: String(totalProducts),
      icon: Package,
      accent: "bg-brand-ivory text-brand-coffee",
    },
    {
      label: "Stok Menipis",
      value: String(lowStockProducts.length),
      icon: AlertTriangle,
      accent:
        lowStockProducts.length > 0
          ? "bg-rose-50 text-rose-700"
          : "bg-brand-ivory text-brand-coffeeMuted",
    },
    {
      label: "Total Pelanggan",
      value: String(customerCount),
      icon: Users,
      accent: "bg-brand-ivory text-brand-caramelDark",
    },
  ];

  return (
    <AdminShell profile={session.profile} settings={settings}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-brand-caramel">
              Ringkasan Bisnis Real-Time
            </span>
            <h1 className="font-serif text-2xl sm:text-3xl font-bold text-brand-coffee">
              Dashboard Admin {settings.store_name}
            </h1>
          </div>
          <Link
            href="/admin/reports"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-brand-coffee text-white text-xs font-bold hover:bg-brand-coffeeLight"
          >
            <span>Buka Laporan Penjualan</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Bento KPI Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-4">
          {kpis.map((kpi) => {
            const Icon = kpi.icon;
            return (
              <div
                key={kpi.label}
                className="bg-white rounded-3xl p-4 border border-brand-latte/70 shadow-soft flex flex-col justify-between gap-3"
              >
                <div
                  className={`w-9 h-9 rounded-2xl flex items-center justify-center ${kpi.accent}`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-brand-coffeeMuted">
                    {kpi.label}
                  </p>
                  <p className="font-serif text-lg font-bold text-brand-coffee mt-0.5 truncate">
                    {kpi.value}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Charts */}
        <AdminDashboardCharts data={chartData} />

        {/* Bento Bottom Row: Top Products + Recent Orders + Recent Activities */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 bg-white rounded-3xl p-6 border border-brand-latte/70 shadow-soft space-y-4">
            <h2 className="font-serif text-lg font-bold text-brand-coffee">
              Produk Terlaris
            </h2>
            {topProducts.length === 0 ? (
              <p className="text-xs text-brand-coffeeMuted">
                Belum ada data penjualan terverifikasi.
              </p>
            ) : (
              <div className="space-y-3">
                {topProducts.map((tp, idx) => (
                  <div
                    key={tp.name}
                    className="flex items-center justify-between rounded-2xl bg-brand-cream/60 p-3 border border-brand-latte/50"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-6 h-6 rounded-full bg-brand-coffee text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-brand-coffee truncate">
                          {tp.name}
                        </p>
                        <p className="text-[11px] text-brand-coffeeMuted">
                          {tp.qty} terjual
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-brand-caramelDark shrink-0">
                      {formatRupiah(tp.revenue)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-4 bg-white rounded-3xl p-6 border border-brand-latte/70 shadow-soft space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-lg font-bold text-brand-coffee">
                Pesanan Terbaru
              </h2>
              <Link
                href="/admin/orders"
                className="text-xs font-bold text-brand-caramelDark hover:underline"
              >
                Semua →
              </Link>
            </div>
            {orders.length === 0 ? (
              <p className="text-xs text-brand-coffeeMuted">Belum ada pesanan masuk.</p>
            ) : (
              <div className="space-y-2.5">
                {orders.slice(0, 5).map((o) => {
                  const isRejected =
                    o.order_status !== "Dibatalkan" && o.payment_status === "Ditolak";
                  const badgeLabel = isRejected ? "Ditolak" : o.order_status;
                  const badgeClass = isRejected
                    ? getPaymentStatusColor("Ditolak")
                    : getOrderStatusColor(o.order_status);

                  return (
                    <Link
                      key={o.id}
                      href="/admin/orders"
                      className={`block rounded-2xl border p-3 transition-colors ${
                        isRejected || o.order_status === "Dibatalkan"
                          ? "border-rose-200 bg-rose-50/40 hover:border-rose-300"
                          : "border-brand-latte/60 hover:border-brand-caramel"
                      }`}
                    >
                      <div className="flex justify-between text-xs font-bold text-brand-coffee">
                        <span>{o.order_number}</span>
                        <span>{formatRupiah(o.total)}</span>
                      </div>
                      <div className="flex justify-between items-center mt-1 text-[10px]">
                        <span className="text-brand-coffeeMuted truncate max-w-[140px]">
                          {o.recipient_name}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full font-bold border ${badgeClass}`}
                        >
                          {badgeLabel}
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          <div className="lg:col-span-4 bg-white rounded-3xl p-6 border border-brand-latte/70 shadow-soft space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-lg font-bold text-brand-coffee">
                Aktivitas Stok Terbaru
              </h2>
              <Activity className="w-4 h-4 text-brand-caramel" />
            </div>
            {movements.length === 0 ? (
              <p className="text-xs text-brand-coffeeMuted">
                Belum ada catatan pergerakan stok.
              </p>
            ) : (
              <div className="space-y-2.5">
                {movements.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-2xl bg-brand-cream/60 p-3 border border-brand-latte/50 text-xs"
                  >
                    <div className="flex justify-between font-bold text-brand-coffee">
                      <span className="truncate">{m.product?.name || "Produk"}</span>
                      <span
                        className={
                          m.quantity >= 0 ? "text-emerald-700" : "text-rose-700"
                        }
                      >
                        {m.quantity >= 0 ? `+${m.quantity}` : m.quantity}
                      </span>
                    </div>
                    <p className="text-[11px] text-brand-coffeeMuted mt-0.5 line-clamp-1">
                      {m.description}
                    </p>
                    <p className="text-[10px] text-brand-coffeeMuted mt-0.5">
                      {formatDateTime(m.created_at)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
