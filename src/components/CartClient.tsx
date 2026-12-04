"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  Trash2,
  Plus,
  Minus,
  ShoppingBag,
  ArrowRight,
  AlertTriangle,
  Loader2,
} from "lucide-react";
import type { CartItem, StoreSettings } from "@/types/database";
import { formatRupiah } from "@/lib/utils";
import { useToast } from "./ToastProvider";

interface CartClientProps {
  initialItems: CartItem[];
  settings: StoreSettings;
}

export function CartClient({ initialItems, settings }: CartClientProps) {
  const router = useRouter();
  const toast = useToast();
  const [items, setItems] = useState<CartItem[]>(initialItems);
  const [busyId, setBusyId] = useState<string | null>(null);

  const subtotal = items.reduce(
    (sum, item) => sum + (item.product?.price ?? 0) * item.quantity,
    0
  );
  const freeShippingThreshold = 35000;
  const estimatedShipping =
    items.length === 0 ? 0 : subtotal >= freeShippingThreshold ? 0 : settings.shipping_cost;
  const total = subtotal + estimatedShipping;

  const hasStockIssue = items.some(
    (item) =>
      !item.product ||
      !item.product.is_active ||
      item.product.stock <= 0 ||
      item.quantity > item.product.stock
  );

  async function updateQuantity(item: CartItem, nextQty: number) {
    if (nextQty < 1) return;
    if (item.product && nextQty > item.product.stock) {
      toast.error("Stok Tidak Mencukupi", `Stok tersisa ${item.product.stock}`);
      return;
    }

    setBusyId(item.id);
    try {
      const res = await fetch("/api/cart", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemId: item.id, quantity: nextQty }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error("Gagal memperbarui", data.error || "Terjadi kesalahan");
        return;
      }
      setItems((prev) =>
        prev.map((it) => (it.id === item.id ? { ...it, quantity: nextQty } : it))
      );
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function removeItem(itemId: string) {
    setBusyId(itemId);
    try {
      const res = await fetch(`/api/cart?itemId=${encodeURIComponent(itemId)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        toast.error("Gagal menghapus item");
        return;
      }
      setItems((prev) => prev.filter((it) => it.id !== itemId));
      toast.info("Produk dihapus dari keranjang");
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  if (items.length === 0) {
    return (
      <div className="bg-white rounded-3xl p-12 border border-brand-latte/70 shadow-soft text-center space-y-4">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-brand-ivory flex items-center justify-center text-brand-caramel">
          <ShoppingBag className="w-8 h-8" />
        </div>
        <h1 className="font-serif text-2xl font-bold text-brand-coffee">
          Keranjang Belanja Masih Kosong
        </h1>
        <p className="text-xs text-brand-coffeeMuted max-w-md mx-auto">
          Tambahkan Silky Pudding Caramel, Coffee Dalgona, atau Bundling Package favorit Anda dari katalog.
        </p>
        <Link
          href="/catalog"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-brand-coffee text-white text-xs font-bold hover:bg-brand-coffeeLight transition-colors"
        >
          <span>Mulai Belanja</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-8 space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="font-serif text-2xl font-bold text-brand-coffee">
            Keranjang Belanja ({items.reduce((s, i) => s + i.quantity, 0)} item)
          </h1>
          <Link
            href="/catalog"
            className="text-xs font-bold text-brand-caramelDark hover:underline"
          >
            + Tambah Menu Lain
          </Link>
        </div>

        {items.map((item) => {
          const prod = item.product;
          const stockInsufficient =
            !prod || !prod.is_active || prod.stock <= 0 || item.quantity > prod.stock;
          const isBusy = busyId === item.id;

          return (
            <div
              key={item.id}
              className="bg-white rounded-3xl p-4 sm:p-5 border border-brand-latte/70 shadow-soft flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
            >
              <div className="flex items-center gap-4 min-w-0">
                <img
                  src={prod?.image_url || "/images/silky_pudding_caramel.jpg"}
                  alt={prod?.name || "Produk"}
                  className="w-20 h-20 rounded-2xl object-cover border border-brand-latte shrink-0"
                />
                <div className="min-w-0 space-y-1">
                  <Link
                    href={prod ? `/catalog/${prod.slug}` : "/catalog"}
                    className="font-serif text-base font-bold text-brand-coffee hover:text-brand-caramel block truncate"
                  >
                    {prod?.name || "Produk tidak tersedia"}
                  </Link>
                  <p className="text-xs font-bold text-brand-caramelDark">
                    {formatRupiah(prod?.price ?? 0)}
                  </p>
                  {item.customization && (
                    <p className="text-[11px] text-brand-coffeeMuted">
                      {[
                        item.customization.sweetness,
                        ...(item.customization.toppings ?? []),
                        item.customization.notes,
                      ]
                        .filter(Boolean)
                        .join(" • ")}
                    </p>
                  )}
                  {stockInsufficient ? (
                    <p className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>
                        {prod && prod.stock > 0
                          ? `Stok hanya tersisa ${prod.stock}`
                          : "Produk sedang habis / nonaktif"}
                      </span>
                    </p>
                  ) : (
                    <p className="text-[11px] text-emerald-700 font-medium">
                      Stok tersedia: {prod?.stock}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-4 w-full sm:w-auto">
                <div className="inline-flex items-center rounded-full border border-brand-latte bg-brand-cream/60 p-1">
                  <button
                    type="button"
                    disabled={isBusy || item.quantity <= 1}
                    onClick={() => updateQuantity(item, item.quantity - 1)}
                    className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white disabled:opacity-40 cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-9 text-center text-xs font-bold">
                    {isBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin mx-auto" /> : item.quantity}
                  </span>
                  <button
                    type="button"
                    disabled={isBusy || !prod || item.quantity >= prod.stock}
                    onClick={() => updateQuantity(item, item.quantity + 1)}
                    className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white disabled:opacity-40 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="text-right min-w-[90px]">
                  <p className="text-sm font-bold text-brand-coffee">
                    {formatRupiah((prod?.price ?? 0) * item.quantity)}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => removeItem(item.id)}
                  aria-label="Hapus item"
                  className="p-2 rounded-xl text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Summary Card */}
      <div className="lg:col-span-4 bg-white rounded-3xl p-6 border border-brand-latte/70 shadow-warm space-y-5 sticky top-24">
        <h2 className="font-serif text-xl font-bold text-brand-coffee">
          Ringkasan Pesanan
        </h2>

        <div className="space-y-3 text-sm">
          <div className="flex justify-between text-brand-coffeeMuted">
            <span>Subtotal Produk</span>
            <span className="font-semibold text-brand-coffee">{formatRupiah(subtotal)}</span>
          </div>
          <div className="flex justify-between text-brand-coffeeMuted">
            <span>Estimasi Ongkos Kirim</span>
            <span className="font-semibold text-brand-coffee">
              {estimatedShipping === 0 ? "Gratis" : formatRupiah(estimatedShipping)}
            </span>
          </div>
          {subtotal < freeShippingThreshold ? (
            <div className="rounded-2xl bg-brand-ivory px-3.5 py-2.5 space-y-2">
              <p className="text-[11px] text-brand-caramelDark font-medium">
                Tambah {formatRupiah(freeShippingThreshold - subtotal)} lagi untuk gratis ongkir!
              </p>
              <div className="h-1.5 w-full rounded-full bg-brand-latte overflow-hidden">
                <div
                  className="h-full rounded-full bg-brand-caramel transition-all duration-300"
                  style={{
                    width: `${Math.min(100, Math.round((subtotal / freeShippingThreshold) * 100))}%`,
                  }}
                />
              </div>
            </div>
          ) : (
            <p className="text-[11px] rounded-2xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-emerald-800 font-semibold">
              Selamat! Anda mendapatkan Gratis Ongkir.
            </p>
          )}
          <div className="pt-3 border-t border-brand-latte flex justify-between text-base font-bold text-brand-coffee">
            <span>Total Pembayaran</span>
            <span className="text-brand-caramelDark">{formatRupiah(total)}</span>
          </div>
        </div>

        {hasStockIssue && (
          <div className="rounded-2xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-800">
            Sesuaikan kuantitas atau hapus produk yang stoknya habis sebelum melanjutkan ke checkout.
          </div>
        )}

        <button
          type="button"
          disabled={hasStockIssue}
          onClick={() => router.push("/checkout")}
          className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-brand-coffee text-white py-3.5 text-sm font-bold hover:bg-brand-coffeeLight transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <span>Lanjut ke Checkout</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
