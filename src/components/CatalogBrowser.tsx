"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Search, SlidersHorizontal, Star, PackageCheck } from "lucide-react";
import type { Category, Product, StoreSettings } from "@/types/database";
import { cn, formatRupiah } from "@/lib/utils";
import { AddToCartButton } from "./AddToCartButton";
import { WhatsAppButton } from "./WhatsAppButton";

interface CatalogBrowserProps {
  products: Product[];
  categories: Category[];
  settings: StoreSettings;
  initialCategory?: string;
}

type SortOption = "popular" | "price_asc" | "price_desc" | "rating";

export function CatalogBrowser({
  products,
  categories,
  settings,
  initialCategory = "all",
}: CatalogBrowserProps) {
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory);
  const [sortBy, setSortBy] = useState<SortOption>("popular");
  const [quantities, setQuantities] = useState<Record<string, number>>({});

  // Debounce search query (300ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim().toLowerCase());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const filteredProducts = useMemo(() => {
    const list = products.filter((p) => {
      const matchesCat =
        selectedCategory === "all" || p.category?.slug === selectedCategory;
      const matchesSearch =
        !debouncedSearch ||
        p.name.toLowerCase().includes(debouncedSearch) ||
        p.description.toLowerCase().includes(debouncedSearch) ||
        (p.category?.name.toLowerCase().includes(debouncedSearch) ?? false);
      return matchesCat && matchesSearch;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "price_asc") return a.price - b.price;
      if (sortBy === "price_desc") return b.price - a.price;
      if (sortBy === "rating") return (b.avg_rating ?? 0) - (a.avg_rating ?? 0);
      // popular: featured first, then review_count
      const featDiff = Number(b.is_featured) - Number(a.is_featured);
      if (featDiff !== 0) return featDiff;
      return (b.review_count ?? 0) - (a.review_count ?? 0);
    });
  }, [products, selectedCategory, debouncedSearch, sortBy]);

  function getQty(id: string) {
    return quantities[id] ?? 1;
  }

  function updateQty(id: string, next: number, maxStock: number) {
    const clamped = Math.max(1, Math.min(next, Math.max(1, maxStock)));
    setQuantities((prev) => ({ ...prev, [id]: clamped }));
  }

  return (
    <div className="space-y-8">
      {/* Header & Search Controls */}
      <div className="bg-white rounded-3xl p-6 border border-brand-latte/70 shadow-soft space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-brand-caramel block">
              Katalog Resmi
            </span>
            <h1 className="font-serif text-2xl sm:text-3xl font-bold text-brand-coffee">
              Menu Artisanal SILKY &amp; SIP
            </h1>
          </div>
          <WhatsAppButton
            whatsappNumber={settings.whatsapp_number}
            message={`Halo Admin ${settings.store_name}, saya ingin bertanya mengenai ketersediaan menu di katalog.`}
            label="Tanya Admin via WhatsApp"
            variant="outline"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          {/* Search Input */}
          <div className="md:col-span-6 relative">
            <Search className="w-4 h-4 text-brand-coffeeMuted absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Cari Silky Pudding, Coffee Dalgona, Bundle..."
              className="w-full rounded-2xl border border-brand-latte bg-brand-cream/50 pl-11 pr-4 py-2.5 text-sm text-brand-coffee focus:outline-none focus:border-brand-caramel"
            />
          </div>

          {/* Sort Select */}
          <div className="md:col-span-6 flex flex-wrap items-center justify-between md:justify-end gap-2">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-brand-coffeeMuted">
              <SlidersHorizontal className="w-3.5 h-3.5 text-brand-caramel" />
              <span>Urutkan:</span>
            </div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="rounded-2xl border border-brand-latte bg-brand-cream/50 px-4 py-2.5 text-xs font-semibold text-brand-coffee focus:outline-none focus:border-brand-caramel"
            >
              <option value="popular">Terpopuler &amp; Unggulan</option>
              <option value="price_asc">Harga: Termurah</option>
              <option value="price_desc">Harga: Termahal</option>
              <option value="rating">Rating Tertinggi</option>
            </select>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => setSelectedCategory("all")}
            className={cn(
              "px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer",
              selectedCategory === "all"
                ? "bg-brand-coffee text-white"
                : "bg-brand-ivory text-brand-coffeeMuted hover:bg-brand-latte/70"
            )}
          >
            Semua Menu ({products.length})
          </button>
          {categories.map((cat) => {
            const count = products.filter((p) => p.category?.slug === cat.slug).length;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.slug)}
                className={cn(
                  "px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer",
                  selectedCategory === cat.slug
                    ? "bg-brand-coffee text-white"
                    : "bg-brand-ivory text-brand-coffeeMuted hover:bg-brand-latte/70"
                )}
              >
                {cat.name} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Product Grid */}
      {filteredProducts.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 border border-brand-latte/70 text-center space-y-3">
          <p className="font-serif text-xl font-bold text-brand-coffee">
            Produk tidak ditemukan
          </p>
          <p className="text-xs text-brand-coffeeMuted">
            Coba ubah kata kunci pencarian atau pilih kategori lain.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchInput("");
              setSelectedCategory("all");
            }}
            className="px-5 py-2 rounded-full bg-brand-caramel text-white text-xs font-bold cursor-pointer"
          >
            Reset Filter
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProducts.map((product) => {
            const qty = getQty(product.id);
            const inStock = product.stock > 0;
            return (
              <div
                key={product.id}
                className="bg-white rounded-3xl p-4 border border-brand-latte/70 shadow-soft hover:shadow-warm transition-all flex flex-col justify-between"
              >
                <div>
                  <Link
                    href={`/catalog/${product.slug}`}
                    className="block relative aspect-[3/2] rounded-2xl overflow-hidden bg-brand-ivory mb-4 group"
                  >
                    <img
                      src={product.image_url || "/images/silky_pudding_caramel.jpg"}
                      alt={product.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    {product.badge && (
                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/95 text-[10px] font-bold text-brand-coffee shadow-xs">
                        {product.badge}
                      </span>
                    )}
                    <span
                      className={cn(
                        "absolute top-3 right-3 px-2.5 py-1 rounded-full text-[10px] font-bold shadow-xs",
                        inStock
                          ? "bg-emerald-50/95 text-emerald-800"
                          : "bg-rose-100/95 text-rose-800"
                      )}
                    >
                      {inStock ? `Stok: ${product.stock}` : "Stok Habis"}
                    </span>
                  </Link>

                  <div className="px-1 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-brand-caramel">
                        {product.category?.name || "Menu"}
                      </span>
                      <div className="flex items-center gap-1 text-xs font-semibold text-brand-coffee">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        <span>
                          {product.review_count && product.review_count > 0
                            ? product.avg_rating?.toFixed(1)
                            : "Baru"}
                        </span>
                        <span className="text-brand-coffeeMuted text-[11px]">
                          ({product.review_count ?? 0})
                        </span>
                      </div>
                    </div>

                    <div className="flex items-baseline justify-between gap-2">
                      <Link
                        href={`/catalog/${product.slug}`}
                        className="font-serif text-lg font-bold text-brand-coffee hover:text-brand-caramel transition-colors"
                      >
                        {product.name}
                      </Link>
                      <span className="font-bold text-base text-brand-caramelDark shrink-0">
                        {formatRupiah(product.price)}
                      </span>
                    </div>

                    <p className="text-xs text-brand-coffeeMuted leading-relaxed line-clamp-3">
                      {product.description}
                    </p>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-brand-latte/40 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="inline-flex items-center rounded-full border border-brand-latte bg-brand-cream/60 p-1">
                      <button
                        type="button"
                        disabled={!inStock || qty <= 1}
                        onClick={() => updateQty(product.id, qty - 1, product.stock)}
                        className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-brand-coffee hover:bg-white disabled:opacity-40 cursor-pointer"
                      >
                        -
                      </button>
                      <span className="w-8 text-center text-xs font-bold text-brand-coffee">
                        {qty}
                      </span>
                      <button
                        type="button"
                        disabled={!inStock || qty >= product.stock}
                        onClick={() => updateQty(product.id, qty + 1, product.stock)}
                        className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-brand-coffee hover:bg-white disabled:opacity-40 cursor-pointer"
                      >
                        +
                      </button>
                    </div>

                    <AddToCartButton
                      productId={product.id}
                      productName={product.name}
                      stock={product.stock}
                      isActive={product.is_active}
                      quantity={qty}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[11px]">
                    <Link
                      href={`/catalog/${product.slug}`}
                      className="font-semibold text-brand-caramelDark hover:underline inline-flex items-center gap-1"
                    >
                      <PackageCheck className="w-3.5 h-3.5" />
                      <span>Lihat Detail &amp; Ulasan</span>
                    </Link>
                    <WhatsAppButton
                      whatsappNumber={settings.whatsapp_number}
                      message={`Halo Admin ${settings.store_name}, saya ingin bertanya tentang produk "${product.name}" (${formatRupiah(product.price)}).`}
                      label="Tanya Produk"
                      variant="subtle"
                      className="px-3 py-1 text-[11px]"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
