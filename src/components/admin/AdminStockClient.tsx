"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AlertTriangle, Loader2, Boxes } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Product, StockMovement } from "@/types/database";
import { formatDateTime } from "@/lib/utils";
import { useToast } from "@/components/ToastProvider";

interface AdminStockClientProps {
  initialProducts: Product[];
  initialMovements: StockMovement[];
}

export function AdminStockClient({
  initialProducts,
  initialMovements,
}: AdminStockClientProps) {
  const router = useRouter();
  const toast = useToast();

  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [movements] = useState<StockMovement[]>(initialMovements);

  const [productId, setProductId] = useState(initialProducts[0]?.id ?? "");
  const [movementType, setMovementType] = useState<"in" | "out" | "adjustment">("in");
  const [quantity, setQuantity] = useState("10");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const lowStockProducts = products.filter((p) => p.stock <= p.minimum_stock);

  async function handleStockAdjust(e: React.FormEvent) {
    e.preventDefault();
    const qtyNum = Number(quantity);
    if (!Number.isInteger(qtyNum) || qtyNum < 0) {
      toast.error("Jumlah stok harus bilangan bulat >= 0");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/stock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          movementType,
          quantity: qtyNum,
          description,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error("Gagal memperbarui stok", data.error || "Terjadi kesalahan");
        return;
      }

      setProducts((prev) =>
        prev.map((p) =>
          p.id === productId ? { ...p, stock: data.result.new_stock } : p
        )
      );
      setDescription("");
      toast.success(
        "Stok Diperbarui",
        `Stok baru: ${data.result.new_stock} unit`
      );
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  }

  async function updateMinimumStock(prodId: string, nextMin: number) {
    if (nextMin < 0) return;
    const supabase = createClient();
    if (!supabase) return;

    const { error } = await supabase
      .from("products")
      .update({ minimum_stock: nextMin })
      .eq("id", prodId);

    if (error) {
      toast.error("Gagal menyimpan batas minimum", error.message);
      return;
    }
    setProducts((prev) =>
      prev.map((p) => (p.id === prodId ? { ...p, minimum_stock: nextMin } : p))
    );
    toast.success("Batas minimum stok diperbarui");
  }

  return (
    <div className="space-y-6">
      <div>
        <span className="text-[11px] font-bold uppercase tracking-wider text-brand-caramel">
          Inventori &amp; Pergerakan
        </span>
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-brand-coffee">
          Kelola Stok Produk
        </h1>
      </div>

      {/* Low Stock Alert */}
      {lowStockProducts.length > 0 && (
        <div className="rounded-3xl bg-amber-50 border border-amber-200 p-5 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-900 space-y-1">
            <p className="font-bold">
              Peringatan Stok Menipis ({lowStockProducts.length} produk)
            </p>
            <p>
              {lowStockProducts
                .map((p) => `${p.name} (sisa ${p.stock}, min ${p.minimum_stock})`)
                .join(" • ")}
            </p>
          </div>
        </div>
      )}

      {/* Adjust Stock Form */}
      <form
        onSubmit={handleStockAdjust}
        className="bg-white rounded-3xl p-6 border border-brand-latte/70 shadow-soft space-y-4"
      >
        <h2 className="font-serif text-lg font-bold text-brand-coffee flex items-center gap-2">
          <Boxes className="w-4 h-4 text-brand-caramel" />
          <span>Penyesuaian Stok Transaksional</span>
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-bold text-brand-coffee mb-1.5">
              Pilih Produk
            </label>
            <select
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              className="w-full rounded-2xl border border-brand-latte bg-brand-cream/50 px-4 py-2.5 text-sm"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} (Stok: {p.stock})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-brand-coffee mb-1.5">
              Tipe Perubahan
            </label>
            <select
              value={movementType}
              onChange={(e) =>
                setMovementType(e.target.value as "in" | "out" | "adjustment")
              }
              className="w-full rounded-2xl border border-brand-latte bg-brand-cream/50 px-4 py-2.5 text-sm"
            >
              <option value="in">Tambah Stok (+)</option>
              <option value="out">Kurangi Stok (-)</option>
              <option value="adjustment">Atur Jumlah Stok (=)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-brand-coffee mb-1.5">
              Jumlah
            </label>
            <input
              type="number"
              min={0}
              required
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="w-full rounded-2xl border border-brand-latte bg-brand-cream/50 px-4 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-brand-coffee mb-1.5">
              Keterangan
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Contoh: Restock harian dapur"
              className="w-full rounded-2xl border border-brand-latte bg-brand-cream/50 px-4 py-2.5 text-sm"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting || !productId}
          className="inline-flex items-center gap-2 rounded-full bg-brand-coffee text-white px-6 py-2.5 text-xs font-bold hover:bg-brand-coffeeLight cursor-pointer disabled:opacity-60"
        >
          {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>Simpan Penyesuaian Stok</span>
        </button>
      </form>

      {/* Current Stock Table */}
      <div className="bg-white rounded-3xl border border-brand-latte/70 shadow-soft overflow-hidden">
        <div className="px-6 py-4 border-b border-brand-latte/60">
          <h2 className="font-serif text-lg font-bold text-brand-coffee">
            Stok Produk Saat Ini
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-brand-ivory text-[11px] uppercase tracking-wider text-brand-coffeeMuted border-b border-brand-latte">
                <th className="py-3 px-4 font-bold">Produk</th>
                <th className="py-3 px-4 font-bold">Stok Tersedia</th>
                <th className="py-3 px-4 font-bold">Batas Minimum</th>
                <th className="py-3 px-4 font-bold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-latte/50">
              {products.map((p) => {
                const isLow = p.stock <= p.minimum_stock;
                return (
                  <tr key={p.id}>
                    <td className="py-3 px-4 font-bold text-brand-coffee">{p.name}</td>
                    <td className="py-3 px-4 font-bold text-brand-caramelDark">
                      {p.stock}
                    </td>
                    <td className="py-3 px-4">
                      <input
                        type="number"
                        min={0}
                        defaultValue={p.minimum_stock}
                        onBlur={(e) =>
                          updateMinimumStock(p.id, Number(e.target.value))
                        }
                        className="w-20 rounded-xl border border-brand-latte bg-brand-cream/50 px-2.5 py-1 text-xs"
                      />
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                          p.stock === 0
                            ? "bg-rose-100 text-rose-800"
                            : isLow
                            ? "bg-amber-100 text-amber-800"
                            : "bg-emerald-100 text-emerald-800"
                        }`}
                      >
                        {p.stock === 0 ? "Habis" : isLow ? "Hampir Habis" : "Aman"}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Stock Movement History */}
      <div className="bg-white rounded-3xl border border-brand-latte/70 shadow-soft overflow-hidden">
        <div className="px-6 py-4 border-b border-brand-latte/60">
          <h2 className="font-serif text-lg font-bold text-brand-coffee">
            Riwayat Perubahan Stok
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-brand-ivory text-[11px] uppercase tracking-wider text-brand-coffeeMuted border-b border-brand-latte">
                <th className="py-3 px-4 font-bold">Waktu</th>
                <th className="py-3 px-4 font-bold">Produk</th>
                <th className="py-3 px-4 font-bold">Tipe</th>
                <th className="py-3 px-4 font-bold">Perubahan</th>
                <th className="py-3 px-4 font-bold">Keterangan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-latte/50">
              {movements.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-brand-coffeeMuted">
                    Belum ada riwayat perubahan stok.
                  </td>
                </tr>
              ) : (
                movements.map((m) => (
                  <tr key={m.id}>
                    <td className="py-3 px-4 text-brand-coffeeMuted">
                      {formatDateTime(m.created_at)}
                    </td>
                    <td className="py-3 px-4 font-bold text-brand-coffee">
                      {m.product?.name || "-"}
                    </td>
                    <td className="py-3 px-4 uppercase text-[11px] font-semibold">
                      {m.movement_type}
                    </td>
                    <td
                      className={`py-3 px-4 font-bold ${
                        m.quantity >= 0 ? "text-emerald-700" : "text-rose-700"
                      }`}
                    >
                      {m.quantity >= 0 ? `+${m.quantity}` : m.quantity}
                    </td>
                    <td className="py-3 px-4 text-brand-coffeeMuted">{m.description}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
