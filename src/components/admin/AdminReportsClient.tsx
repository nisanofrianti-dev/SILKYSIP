"use client";

import { useMemo, useState } from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { Download, Calendar } from "lucide-react";
import type { Order } from "@/types/database";
import { cn, formatDateShort, formatRupiah } from "@/lib/utils";

type RangePreset = "today" | "week" | "month" | "year" | "custom";

export interface ReportOrder extends Order {
  order_items: Array<{
    id: string;
    order_id: string;
    product_id: string | null;
    product_name: string;
    price: number;
    quantity: number;
    subtotal: number;
    product?: {
      category?: { name: string } | null;
    } | null;
  }>;
}

const PIE_COLORS = ["#C67D38", "#23150F", "#DF9B52", "#9E5B20", "#685348"];

export function AdminReportsClient({
  verifiedOrders,
}: {
  verifiedOrders: ReportOrder[];
}) {
  const [preset, setPreset] = useState<RangePreset>("month");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");

  const filteredOrders = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    return verifiedOrders.filter((o) => {
      const created = new Date(o.created_at);
      if (preset === "today") {
        return created >= startOfToday;
      }
      if (preset === "week") {
        const weekAgo = new Date(startOfToday);
        weekAgo.setDate(weekAgo.getDate() - 6);
        return created >= weekAgo;
      }
      if (preset === "month") {
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        return created >= monthStart;
      }
      if (preset === "year") {
        const yearStart = new Date(now.getFullYear(), 0, 1);
        return created >= yearStart;
      }
      if (preset === "custom") {
        const afterStart = customStart
          ? created >= new Date(`${customStart}T00:00:00`)
          : true;
        const beforeEnd = customEnd
          ? created <= new Date(`${customEnd}T23:59:59`)
          : true;
        return afterStart && beforeEnd;
      }
      return true;
    });
  }, [verifiedOrders, preset, customStart, customEnd]);

  // KPI metrics
  const totalRevenue = filteredOrders.reduce((s, o) => s + o.total, 0);
  const txCount = filteredOrders.length;
  const avgTx = txCount > 0 ? Math.round(totalRevenue / txCount) : 0;

  const { dailySeries, productSeries, categorySeries, totalItemsSold, bestProduct } =
    useMemo(() => {
      const dailyMap = new Map<string, { date: string; sales: number; revenue: number }>();
      const prodMap = new Map<string, { name: string; qty: number; revenue: number }>();
      const catMap = new Map<string, { name: string; value: number }>();
      let itemsCount = 0;

      for (const order of [...filteredOrders].reverse()) {
        const day = formatDateShort(order.created_at);
        const dayEntry = dailyMap.get(day) ?? { date: day, sales: 0, revenue: 0 };
        dayEntry.sales += 1;
        dayEntry.revenue += order.total;
        dailyMap.set(day, dayEntry);

        for (const item of order.order_items ?? []) {
          itemsCount += item.quantity;

          const pEntry = prodMap.get(item.product_name) ?? {
            name: item.product_name,
            qty: 0,
            revenue: 0,
          };
          pEntry.qty += item.quantity;
          pEntry.revenue += item.subtotal;
          prodMap.set(item.product_name, pEntry);

          const catName = item.product?.category?.name || "Menu Lainnya";
          const cEntry = catMap.get(catName) ?? { name: catName, value: 0 };
          cEntry.value += item.subtotal;
          catMap.set(catName, cEntry);
        }
      }

      const prodArr = Array.from(prodMap.values()).sort((a, b) => b.qty - a.qty);

      return {
        dailySeries: Array.from(dailyMap.values()),
        productSeries: prodArr,
        categorySeries: Array.from(catMap.values()),
        totalItemsSold: itemsCount,
        bestProduct: prodArr[0]?.name || "-",
      };
    }, [filteredOrders]);

  function handleExportCsv() {
    const headers = [
      "Nomor Pesanan",
      "Tanggal",
      "Penerima",
      "Subtotal",
      "Ongkir",
      "Total",
      "Status Pembayaran",
      "Status Pesanan",
    ];
    const rows = filteredOrders.map((o) => [
      o.order_number,
      o.created_at,
      `"${o.recipient_name.replace(/"/g, '""')}"`,
      o.subtotal,
      o.shipping_cost,
      o.total,
      o.payment_status,
      o.order_status,
    ]);

    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `laporan-penjualan-silky-sip-${preset}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-brand-caramel">
            Analitik &amp; Keuangan
          </span>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-brand-coffee">
            Laporan Penjualan
          </h1>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          disabled={filteredOrders.length === 0}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-brand-coffee text-white text-xs font-bold hover:bg-brand-coffeeLight cursor-pointer disabled:opacity-50"
        >
          <Download className="w-4 h-4" />
          <span>Export Laporan CSV</span>
        </button>
      </div>

      {/* Date Range Filters */}
      <div className="bg-white rounded-3xl p-4 border border-brand-latte/70 shadow-soft flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              ["today", "Hari Ini"],
              ["week", "Minggu Ini"],
              ["month", "Bulan Ini"],
              ["year", "Tahun Ini"],
              ["custom", "Rentang Custom"],
            ] as [RangePreset, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setPreset(key)}
              className={cn(
                "px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer",
                preset === key
                  ? "bg-brand-caramel text-white"
                  : "bg-brand-ivory text-brand-coffeeMuted hover:text-brand-coffee"
              )}
            >
              {label}
            </button>
          ))}
        </div>

        {preset === "custom" && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Calendar className="w-4 h-4 text-brand-caramel" />
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="rounded-xl border border-brand-latte px-3 py-1.5"
            />
            <span>s/d</span>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="rounded-xl border border-brand-latte px-3 py-1.5"
            />
          </div>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white rounded-3xl p-5 border border-brand-latte/70 shadow-soft">
          <p className="text-[11px] font-semibold text-brand-coffeeMuted">Total Omzet</p>
          <p className="font-serif text-xl font-bold text-brand-caramelDark mt-1">
            {formatRupiah(totalRevenue)}
          </p>
        </div>
        <div className="bg-white rounded-3xl p-5 border border-brand-latte/70 shadow-soft">
          <p className="text-[11px] font-semibold text-brand-coffeeMuted">
            Jumlah Transaksi
          </p>
          <p className="font-serif text-xl font-bold text-brand-coffee mt-1">{txCount}</p>
        </div>
        <div className="bg-white rounded-3xl p-5 border border-brand-latte/70 shadow-soft">
          <p className="text-[11px] font-semibold text-brand-coffeeMuted">
            Produk Terlaris
          </p>
          <p className="font-serif text-lg font-bold text-brand-coffee mt-1 truncate">
            {bestProduct}
          </p>
        </div>
        <div className="bg-white rounded-3xl p-5 border border-brand-latte/70 shadow-soft">
          <p className="text-[11px] font-semibold text-brand-coffeeMuted">
            Rata-Rata Transaksi
          </p>
          <p className="font-serif text-xl font-bold text-brand-coffee mt-1">
            {formatRupiah(avgTx)}
          </p>
        </div>
        <div className="bg-white rounded-3xl p-5 border border-brand-latte/70 shadow-soft">
          <p className="text-[11px] font-semibold text-brand-coffeeMuted">
            Total Produk Terjual
          </p>
          <p className="font-serif text-xl font-bold text-brand-coffee mt-1">
            {totalItemsSold} item
          </p>
        </div>
      </div>

      {filteredOrders.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 border border-brand-latte/70 text-center space-y-2">
          <p className="font-serif text-xl font-bold text-brand-coffee">
            Belum Ada Transaksi Valid pada Rentang Ini
          </p>
          <p className="text-xs text-brand-coffeeMuted">
            Laporan dan diagram hanya dihitung dari transaksi di Supabase dengan status pembayaran Berhasil.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* 1. Line Chart: Grafik Penjualan Harian */}
          <div className="bg-white rounded-3xl p-6 border border-brand-latte/70 shadow-soft space-y-4">
            <h2 className="font-serif text-lg font-bold text-brand-coffee">
              1. Line Chart — Grafik Penjualan Harian
            </h2>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={dailySeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E8DEC8" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#685348" }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#685348" }} />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="sales"
                    name="Transaksi"
                    stroke="#23150F"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: "#C67D38" }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 2. Bar Chart: Perbandingan Penjualan Produk */}
          <div className="bg-white rounded-3xl p-6 border border-brand-latte/70 shadow-soft space-y-4">
            <h2 className="font-serif text-lg font-bold text-brand-coffee">
              2. Bar Chart — Perbandingan Penjualan Produk
            </h2>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={productSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E8DEC8" />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#685348" }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#685348" }} />
                  <Tooltip />
                  <Bar
                    dataKey="qty"
                    name="Jumlah Terjual"
                    fill="#C67D38"
                    radius={[8, 8, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 3. Pie Chart: Persentase Penjualan Kategori */}
          <div className="bg-white rounded-3xl p-6 border border-brand-latte/70 shadow-soft space-y-4">
            <h2 className="font-serif text-lg font-bold text-brand-coffee">
              3. Pie Chart — Persentase Penjualan Kategori
            </h2>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categorySeries}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={95}
                    label
                  >
                    {categorySeries.map((_, idx) => (
                      <Cell
                        key={`cell-${idx}`}
                        fill={PIE_COLORS[idx % PIE_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => formatRupiah(Number(value ?? 0))} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 4. Area Chart: Tren Pendapatan */}
          <div className="bg-white rounded-3xl p-6 border border-brand-latte/70 shadow-soft space-y-4">
            <h2 className="font-serif text-lg font-bold text-brand-coffee">
              4. Area Chart — Tren Pendapatan
            </h2>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dailySeries}>
                  <defs>
                    <linearGradient id="revArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#9E5B20" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#9E5B20" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E8DEC8" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#685348" }} />
                  <YAxis tick={{ fontSize: 11, fill: "#685348" }} />
                  <Tooltip formatter={(value) => formatRupiah(Number(value ?? 0))} />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    name="Pendapatan"
                    stroke="#9E5B20"
                    strokeWidth={2.5}
                    fill="url(#revArea)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
