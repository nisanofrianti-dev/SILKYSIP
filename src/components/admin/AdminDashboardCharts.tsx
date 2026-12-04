"use client";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { formatRupiah } from "@/lib/utils";

export interface DailyChartPoint {
  date: string;
  revenue: number;
  transactions: number;
}

export function AdminDashboardCharts({ data }: { data: DailyChartPoint[] }) {
  if (data.length === 0) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-3xl p-6 border border-brand-latte/70 shadow-soft text-center py-12">
          <p className="font-serif text-base font-bold text-brand-coffee">
            Belum Ada Data Penjualan Terverifikasi
          </p>
          <p className="text-xs text-brand-coffeeMuted mt-1">
            Grafik penjualan harian akan muncul otomatis setelah ada transaksi dengan status pembayaran Berhasil.
          </p>
        </div>
        <div className="bg-white rounded-3xl p-6 border border-brand-latte/70 shadow-soft text-center py-12">
          <p className="font-serif text-base font-bold text-brand-coffee">
            Belum Ada Data Transaksi
          </p>
          <p className="text-xs text-brand-coffeeMuted mt-1">
            Grafik jumlah transaksi akan diperbarui dari data pesanan nyata di Supabase.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Sales Revenue Area Chart */}
      <div className="bg-white rounded-3xl p-6 border border-brand-latte/70 shadow-soft space-y-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-brand-caramel">
            Pendapatan Terverifikasi
          </span>
          <h2 className="font-serif text-lg font-bold text-brand-coffee">
            Diagram Penjualan Harian
          </h2>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data}>
              <defs>
                <linearGradient id="caramelGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#C67D38" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#C67D38" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#E8DEC8" />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#685348" }} />
              <YAxis tick={{ fontSize: 11, fill: "#685348" }} />
              <Tooltip
                formatter={(value) => formatRupiah(Number(value ?? 0))}
                contentStyle={{
                  borderRadius: "14px",
                  borderColor: "#E8DEC8",
                  fontSize: "12px",
                }}
              />
              <Area
                type="monotone"
                dataKey="revenue"
                name="Omzet"
                stroke="#C67D38"
                strokeWidth={2.5}
                fill="url(#caramelGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Transactions Bar Chart */}
      <div className="bg-white rounded-3xl p-6 border border-brand-latte/70 shadow-soft space-y-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-brand-caramel">
            Volume Order
          </span>
          <h2 className="font-serif text-lg font-bold text-brand-coffee">
            Grafik Jumlah Transaksi
          </h2>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E8DEC8" />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#685348" }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#685348" }} />
              <Tooltip
                contentStyle={{
                  borderRadius: "14px",
                  borderColor: "#E8DEC8",
                  fontSize: "12px",
                }}
              />
              <Bar
                dataKey="transactions"
                name="Transaksi"
                fill="#23150F"
                radius={[8, 8, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
