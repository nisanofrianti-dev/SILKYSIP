"use client";

import { useState } from "react";
import { Wand2, Sparkles, Check } from "lucide-react";
import type { Product } from "@/types/database";
import { cn, formatRupiah } from "@/lib/utils";
import { AddToCartButton } from "./AddToCartButton";

const SWEETNESS_LEVELS = ["Less Sweet", "Regular", "Extra Sweet"];
const TOPPING_NOTES = [
  "Wild Honey Drizzle",
  "Extra Caramel Sauce",
  "Vanilla Bean Dust",
  "Whipped Foam Extra",
];

export function CustomStudioClient({ products }: { products: Product[] }) {
  const availableProducts = products.filter((p) => p.is_active);
  const [selectedId, setSelectedId] = useState<string>(availableProducts[0]?.id ?? "");
  const [sweetness, setSweetness] = useState<string>("Regular");
  const [selectedToppings, setSelectedToppings] = useState<string[]>([]);
  const [notes, setNotes] = useState<string>("");
  const [quantity, setQuantity] = useState<number>(1);

  const selectedProduct =
    availableProducts.find((p) => p.id === selectedId) ?? availableProducts[0] ?? null;

  function toggleTopping(topping: string) {
    setSelectedToppings((prev) =>
      prev.includes(topping) ? prev.filter((t) => t !== topping) : [...prev, topping]
    );
  }

  if (!selectedProduct) {
    return (
      <div className="bg-white rounded-3xl p-10 border border-brand-latte text-center">
        <p className="font-serif text-lg font-bold text-brand-coffee">
          Belum ada produk aktif di katalog.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Configuration */}
      <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-8 border border-brand-latte/70 shadow-soft space-y-6">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-ivory text-brand-caramel text-[11px] font-bold uppercase tracking-wider">
            <Wand2 className="w-3.5 h-3.5" />
            <span>Custom Treat Studio</span>
          </span>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-brand-coffee">
            Racik Sajian Favorit Anda
          </h1>
          <p className="text-xs text-brand-coffeeMuted">
            Pilih base menu dari katalog resmi, atur tingkat kemanisan, dan tambahkan preferensi sajian.
          </p>
        </div>

        {/* Step 1: Base Menu */}
        <div className="space-y-3">
          <label className="text-xs font-bold uppercase tracking-wider text-brand-coffee">
            1. Pilih Base Menu
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {availableProducts.map((product) => {
              const active = product.id === selectedProduct.id;
              return (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(product.id);
                    setQuantity((q) => Math.max(1, Math.min(q, Math.max(1, product.stock))));
                  }}
                  className={cn(
                    "flex items-center gap-3 p-3 rounded-2xl border text-left transition-all cursor-pointer",
                    active
                      ? "border-brand-caramel bg-brand-ivory shadow-sm"
                      : "border-brand-latte bg-white hover:border-brand-caramel/50"
                  )}
                >
                  <img
                    src={product.image_url || "/images/silky_pudding_caramel.jpg"}
                    alt={product.name}
                    className="w-14 h-14 rounded-xl object-cover shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="font-serif text-sm font-bold text-brand-coffee truncate">
                      {product.name}
                    </p>
                    <p className="text-xs font-bold text-brand-caramelDark">
                      {formatRupiah(product.price)}
                    </p>
                    <p className="text-[11px] text-brand-coffeeMuted">
                      Stok: {product.stock}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 2: Sweetness */}
        <div className="space-y-3">
          <label className="text-xs font-bold uppercase tracking-wider text-brand-coffee">
            2. Tingkat Kemanisan
          </label>
          <div className="flex flex-wrap gap-2">
            {SWEETNESS_LEVELS.map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => setSweetness(level)}
                className={cn(
                  "px-4 py-2 rounded-full text-xs font-bold border transition-all cursor-pointer",
                  sweetness === level
                    ? "bg-brand-coffee text-white border-brand-coffee"
                    : "bg-brand-cream text-brand-coffee border-brand-latte hover:border-brand-caramel"
                )}
              >
                {level}
              </button>
            ))}
          </div>
        </div>

        {/* Step 3: Topping Preference */}
        <div className="space-y-3">
          <label className="text-xs font-bold uppercase tracking-wider text-brand-coffee">
            3. Preferensi Finishing (Opsional)
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {TOPPING_NOTES.map((topping) => {
              const checked = selectedToppings.includes(topping);
              return (
                <button
                  key={topping}
                  type="button"
                  onClick={() => toggleTopping(topping)}
                  className={cn(
                    "flex items-center justify-between px-4 py-2.5 rounded-2xl border text-xs font-semibold transition-all cursor-pointer",
                    checked
                      ? "bg-brand-ivory border-brand-caramel text-brand-coffee"
                      : "bg-white border-brand-latte text-brand-coffeeMuted hover:border-brand-caramel/60"
                  )}
                >
                  <span>{topping}</span>
                  {checked && <Check className="w-4 h-4 text-brand-caramel" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 4: Custom Note */}
        <div className="space-y-2">
          <label className="text-xs font-bold uppercase tracking-wider text-brand-coffee">
            4. Catatan Tambahan
          </label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Contoh: Es batu terpisah atau saus caramel ekstra di atas..."
            className="w-full rounded-2xl border border-brand-latte bg-brand-cream/50 px-4 py-3 text-sm text-brand-coffee focus:outline-none focus:border-brand-caramel"
          />
        </div>
      </div>

      {/* Preview Card */}
      <div className="lg:col-span-5 bg-brand-coffee text-white rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5 sticky top-24">
        <div className="flex items-center gap-2 text-brand-amber text-xs font-bold uppercase tracking-wider">
          <Sparkles className="w-4 h-4" />
          <span>Ringkasan Custom Treat</span>
        </div>

        <div className="aspect-[4/3] rounded-2xl overflow-hidden border border-white/15 bg-brand-coffeeLight">
          <img
            src={selectedProduct.image_url || "/images/silky_pudding_caramel.jpg"}
            alt={selectedProduct.name}
            className="w-full h-full object-cover"
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-serif text-xl font-bold">{selectedProduct.name}</h2>
            <span className="text-lg font-bold text-brand-amber">
              {formatRupiah(selectedProduct.price * quantity)}
            </span>
          </div>
          <p className="text-xs text-brand-cream/75">
            Kemanisan: <strong>{sweetness}</strong>
          </p>
          {selectedToppings.length > 0 && (
            <p className="text-xs text-brand-cream/75">
              Preferensi: <strong>{selectedToppings.join(", ")}</strong>
            </p>
          )}
          {notes && (
            <p className="text-xs text-brand-cream/75 italic">Catatan: &ldquo;{notes}&rdquo;</p>
          )}
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-white/15">
          <div className="inline-flex items-center rounded-full bg-white/10 p-1">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="w-8 h-8 rounded-full flex items-center justify-center font-bold hover:bg-white/10 cursor-pointer"
            >
              -
            </button>
            <span className="w-8 text-center text-sm font-bold">{quantity}</span>
            <button
              type="button"
              onClick={() =>
                setQuantity((q) => Math.min(Math.max(1, selectedProduct.stock), q + 1))
              }
              className="w-8 h-8 rounded-full flex items-center justify-center font-bold hover:bg-white/10 cursor-pointer"
            >
              +
            </button>
          </div>

          <AddToCartButton
            productId={selectedProduct.id}
            productName={selectedProduct.name}
            stock={selectedProduct.stock}
            isActive={selectedProduct.is_active}
            quantity={quantity}
            customization={{
              sweetness,
              toppings: selectedToppings,
              notes: notes.trim() || undefined,
            }}
            label="Tambahkan ke Keranjang"
            className="bg-brand-caramel hover:bg-brand-caramelLight px-6 py-3 text-xs"
          />
        </div>
      </div>
    </div>
  );
}
