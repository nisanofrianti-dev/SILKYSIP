"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import gsap from "gsap";
import {
  ArrowRight,
  Gift,
  Sparkles,
  Star,
  Bot,
  Wand2,
  Truck,
  ShieldCheck,
  Coffee,
  ShoppingBag,
  QrCode,
} from "lucide-react";
import type { Category, Product, StoreSettings } from "@/types/database";
import { cn, formatRupiah } from "@/lib/utils";
import { VantaHeroBackground } from "./VantaHeroBackground";
import { LottiePlayer } from "./LottiePlayer";
import { AddToCartButton } from "./AddToCartButton";

interface HomeShowcaseProps {
  products: Product[];
  categories: Category[];
  settings: StoreSettings;
}

const FEATURE_PILLARS = [
  {
    title: "Artisanal Dessert & Coffee",
    desc: "Vanilla bean silky pudding & hand-whipped dalgona coffee diracik segar setiap hari dengan bahan pilihan.",
    lottie: "/lottie/dessert-coffee.json?v=2",
    icon: Coffee,
    href: "/catalog",
    cta: "Jelajahi Menu",
    featured: true,
  },
  {
    title: "AI Taste Architect",
    desc: "Konsultasi pairing rasa & budget bersama asisten AI yang memahami seluruh katalog, harga, dan stok terkini.",
    lottie: "/lottie/ai-assistant.json?v=2",
    icon: Bot,
    href: "/ai-assistant",
    cta: "Tanya AI Sekarang",
    featured: true,
  },
  {
    title: "Belanja Praktis & Real-time",
    desc: "Keranjang tersinkron ke akun Anda dengan validasi stok langsung dari database.",
    lottie: "/lottie/shopping.json?v=2",
    icon: ShoppingBag,
    href: "/cart",
    cta: "Buka Keranjang",
    featured: false,
  },
  {
    title: "Pembayaran QRIS Resmi",
    desc: "Bayar mudah via QRIS toko, unggah bukti transfer, dan pantau verifikasi admin.",
    lottie: "/lottie/payment.json?v=2",
    icon: QrCode,
    href: "/payment",
    cta: "Lihat Pembayaran",
    featured: false,
  },
  {
    title: "Pelacakan Pengiriman",
    desc: "Lacak status pesanan dari diproses, siap dikirim, hingga diterima di tangan Anda.",
    lottie: "/lottie/delivery.json?v=2",
    icon: Truck,
    href: "/shipping",
    cta: "Lacak Pesanan",
    featured: false,
  },
];

export function HomeShowcase({ products, categories, settings }: HomeShowcaseProps) {
  const [activeSlug, setActiveSlug] = useState<string>("all");
  const bentoRef = useRef<HTMLDivElement | null>(null);
  const animatedBentoRef = useRef(false);

  useEffect(() => {
    const container = bentoRef.current;
    if (!container || animatedBentoRef.current) return;

    const animateCards = () => {
      if (animatedBentoRef.current) return;
      animatedBentoRef.current = true;
      gsap.fromTo(
        container.querySelectorAll(".gsap-feature-card"),
        { y: 20, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.55,
          stagger: 0.08,
          ease: "power2.out",
          clearProps: "transform,opacity",
        }
      );
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          animateCards();
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );

    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  const filteredProducts = useMemo(() => {
    if (activeSlug === "all") return products;
    return products.filter((p) => p.category?.slug === activeSlug);
  }, [products, activeSlug]);

  const bundleProduct =
    products.find((p) => p.slug === "bundling-package") ?? products[0] ?? null;

  return (
    <>
      {/* Hero Section with Vanta.js NET */}
      <section className="relative overflow-hidden pt-8 pb-16 lg:pt-14 lg:pb-24">
        <VantaHeroBackground />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Column: Copy & CTAs */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55 }}
              className="lg:col-span-7 space-y-6 text-center lg:text-left"
            >
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/90 border border-brand-latte text-brand-caramelDark text-xs font-bold uppercase tracking-wider shadow-xs">
                <Sparkles className="w-3.5 h-3.5 text-brand-caramel" />
                <span>Artisanal Dessert &amp; Coffee</span>
              </div>

              <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-brand-coffee leading-[1.12]">
                Lembut di lidah,
                <br />
                <span className="text-brand-caramel italic font-normal">
                  Manis Bersua Serasi.
                </span>
              </h1>

              <p className="text-base sm:text-lg text-brand-coffeeMuted max-w-xl mx-auto lg:mx-0 leading-relaxed">
                Nikmati kelembutan silky vanilla bean caramel pudding berpadu dengan whipped coffee dalgona artisan. Diseduh dan diracik setiap hari untuk momen hangat Anda.
              </p>

              {/* CTA Buttons */}
              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5 pt-1">
                <Link
                  href="/catalog"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-8 py-4 rounded-full bg-brand-coffee text-white font-semibold text-sm hover:bg-brand-coffeeLight hover:shadow-warm transition-all duration-300 group"
                >
                  <span>Shop Now</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </Link>
                <a
                  href="#signature-creations"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-4 rounded-full bg-white/95 border border-brand-latte text-brand-coffee font-semibold text-sm hover:border-brand-caramel hover:shadow-soft transition-all duration-300"
                >
                  <Wand2 className="w-4 h-4 text-brand-caramel" />
                  <span>Explore Menu</span>
                </a>
                <Link
                  href="/ai-assistant"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-4 rounded-full bg-brand-ivory/95 border border-brand-latte text-brand-caramelDark font-semibold text-sm hover:border-brand-caramel hover:bg-white transition-all duration-300"
                >
                  <Bot className="w-4 h-4 text-brand-caramel" />
                  <span>Tanya AI</span>
                </Link>
              </div>

              {/* Key Value Badges */}
              <div className="grid grid-cols-3 gap-3 sm:gap-4 pt-5 border-t border-brand-latte/70 max-w-lg mx-auto lg:mx-0">
                <div className="rounded-2xl bg-white/75 backdrop-blur-xs border border-brand-latte/60 px-3 py-2.5 text-center lg:text-left">
                  <p className="font-serif text-lg sm:text-2xl font-bold text-brand-coffee">100%</p>
                  <p className="text-[11px] sm:text-xs text-brand-coffeeMuted font-medium">
                    Vanilla Bean Alami
                  </p>
                </div>
                <div className="rounded-2xl bg-white/75 backdrop-blur-xs border border-brand-latte/60 px-3 py-2.5 text-center lg:text-left">
                  <p className="font-serif text-lg sm:text-2xl font-bold text-brand-coffee">Hand</p>
                  <p className="text-[11px] sm:text-xs text-brand-coffeeMuted font-medium">
                    Whipped Coffee
                  </p>
                </div>
                <div className="rounded-2xl bg-white/75 backdrop-blur-xs border border-brand-latte/60 px-3 py-2.5 text-center lg:text-left">
                  <p className="font-serif text-lg sm:text-2xl font-bold text-brand-coffee">Daily</p>
                  <p className="text-[11px] sm:text-xs text-brand-coffeeMuted font-medium">
                    Freshly Made
                  </p>
                </div>
              </div>
            </motion.div>

            {/* Right Column: Visual Showcase */}
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="lg:col-span-5 relative px-1 sm:px-4 lg:px-0"
            >
              <div className="relative mx-auto max-w-md lg:max-w-none">
                <Link
                  href={bundleProduct ? `/catalog/${bundleProduct.slug}` : "/catalog"}
                  className="block relative rounded-3xl overflow-hidden shadow-2xl border-4 border-white aspect-[4/3] bg-brand-ivory group"
                >
                  <img
                    src={bundleProduct?.image_url || "/images/cand_bundle2.jpg"}
                    alt={bundleProduct?.name || "SILKY & SIP Bundling Package"}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-brand-coffee/85 via-brand-coffee/20 to-transparent" />
                  <div className="absolute bottom-5 left-5 right-5 text-white space-y-1.5">
                    <span className="inline-block px-3 py-1 bg-brand-caramel/95 backdrop-blur-md text-[11px] font-bold rounded-full uppercase tracking-wider">
                      {bundleProduct?.badge || "Special Pairing"}
                    </span>
                    <h3 className="font-serif text-xl sm:text-2xl font-bold leading-snug">
                      {bundleProduct?.name || "Bundling Package"}
                    </h3>
                    <p className="text-xs text-brand-cream/90 line-clamp-2">
                      {bundleProduct?.description ||
                        "Paduan lembut vanilla bean pudding dan whipped dalgona coffee."}
                    </p>
                  </div>
                </Link>

                {/* Floating Badge 1 */}
                <div className="hidden sm:flex absolute -top-4 left-2 lg:-left-5 bg-white/95 backdrop-blur-md px-4 py-3 rounded-2xl shadow-xl border border-brand-latte/60 items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-500 flex items-center justify-center">
                    <Star className="w-5 h-5 fill-amber-400 text-amber-400" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-brand-coffee">Artisanal Quality</p>
                    <p className="text-[10px] text-brand-coffeeMuted">Freshly Crafted Daily</p>
                  </div>
                </div>

                {/* Floating Badge 2 */}
                {bundleProduct && (
                  <div className="hidden sm:flex absolute -bottom-4 right-2 lg:-right-5 bg-brand-coffee text-white px-5 py-3.5 rounded-2xl shadow-xl border border-white/10 items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-brand-caramel flex items-center justify-center text-white">
                      <Gift className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-white">
                        {bundleProduct.name}
                      </p>
                      <p className="text-[11px] text-brand-amber font-semibold">
                        Mulai {formatRupiah(bundleProduct.price)}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Trust & Promo Strip */}
      <section className="bg-brand-ivory/80 border-y border-brand-latte/50 py-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-center sm:justify-between gap-4 text-xs text-brand-coffee">
          <div className="inline-flex items-center gap-2 font-semibold">
            <Truck className="w-4 h-4 text-brand-caramel" />
            <span>
              {settings.shipping_cost > 0
                ? "Gratis ongkir minimal belanja Rp 35.000"
                : "Pengiriman aman dengan pelacakan status real-time"}
            </span>
          </div>
          <div className="inline-flex items-center gap-2 font-semibold">
            <ShieldCheck className="w-4 h-4 text-brand-caramel" />
            <span>Pembayaran aman via QRIS resmi toko</span>
          </div>
          <div className="inline-flex items-center gap-2 font-semibold">
            <Sparkles className="w-4 h-4 text-brand-caramel" />
            <span>Racik tingkat kemanisan di Custom Studio</span>
          </div>
        </div>
      </section>

      {/* CURATED MENU - Signature Creations */}
      <section
        id="signature-creations"
        className="py-16 bg-brand-cream border-b border-brand-latte/40"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-brand-caramelDark block mb-1">
                CURATED MENU
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-brand-coffee">
                Signature Creations
              </h2>
            </div>

            {/* Category Filter Pills */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveSlug("all")}
                className={cn(
                  "px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer",
                  activeSlug === "all"
                    ? "bg-brand-caramelDark text-white shadow-sm"
                    : "bg-brand-ivory text-brand-coffeeMuted hover:bg-brand-latte/70 hover:text-brand-coffee"
                )}
              >
                All Treats ({products.length})
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveSlug(cat.slug)}
                  className={cn(
                    "px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer",
                    activeSlug === cat.slug
                      ? "bg-brand-caramelDark text-white shadow-sm"
                      : "bg-brand-ivory text-brand-coffeeMuted hover:bg-brand-latte/70 hover:text-brand-coffee"
                  )}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          {products.length === 0 ? (
            <div className="rounded-3xl border border-brand-latte bg-white/80 px-6 py-12 text-center shadow-soft">
              <h3 className="font-serif text-lg font-bold text-brand-coffee">
                Menu sedang disiapkan
              </h3>
              <p className="mt-2 text-sm text-brand-coffeeMuted">
                Belum ada produk aktif untuk ditampilkan. Silakan cek katalog kembali nanti.
              </p>
              <Link
                href="/catalog"
                className="mt-5 inline-flex items-center gap-2 rounded-full bg-brand-coffee px-5 py-2.5 text-xs font-bold text-white hover:bg-brand-coffeeLight transition-colors"
              >
                Buka Katalog
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="rounded-3xl border border-brand-latte bg-white/80 px-6 py-12 text-center shadow-soft">
              <h3 className="font-serif text-lg font-bold text-brand-coffee">
                Belum ada produk pada kategori ini
              </h3>
              <p className="mt-2 text-sm text-brand-coffeeMuted">
                Pilih kategori lain atau tampilkan semua menu favorit kami.
              </p>
              <button
                type="button"
                onClick={() => setActiveSlug("all")}
                className="mt-5 inline-flex items-center gap-2 rounded-full bg-brand-caramelDark px-5 py-2.5 text-xs font-bold text-white hover:bg-brand-coffee transition-colors cursor-pointer"
              >
                Tampilkan Semua Menu
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredProducts.map((product) => {
                const inStock = product.stock > 0;
                return (
                  <motion.div
                    key={product.id}
                    layout
                    whileHover={{ y: -4 }}
                    transition={{ duration: 0.25 }}
                    className="bg-white rounded-3xl p-4 border border-brand-latte/60 shadow-soft hover:shadow-warm transition-all flex flex-col justify-between"
                  >
                    <div>
                      <Link
                        href={`/catalog/${product.slug}`}
                        className="block relative aspect-[3/2] rounded-2xl overflow-hidden bg-brand-ivory mb-3.5 group"
                      >
                        <img
                          src={product.image_url || "/images/silky_pudding_caramel.jpg"}
                          alt={product.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                        {product.badge && (
                          <div
                            className={cn(
                              "absolute top-3 left-3 text-[10px] font-bold px-2.5 py-1 rounded-full shadow-sm",
                              product.badge.toLowerCase().includes("hemat")
                                ? "bg-brand-caramelDark text-white"
                                : "bg-white/95 backdrop-blur-sm text-brand-coffee"
                            )}
                          >
                            {product.badge}
                          </div>
                        )}
                        <span
                          className={cn(
                            "absolute top-3 right-3 px-2.5 py-1 rounded-full text-[10px] font-bold shadow-xs",
                            inStock
                              ? "bg-emerald-50/95 text-emerald-800"
                              : "bg-rose-100/95 text-rose-800"
                          )}
                        >
                          {inStock ? `Stok: ${product.stock}` : "Habis"}
                        </span>
                      </Link>

                      <div className="px-1 space-y-1.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-brand-caramel block">
                          {product.category?.name || "Signature Menu"}
                        </span>
                        <div className="flex items-baseline justify-between gap-2">
                          <Link
                            href={`/catalog/${product.slug}`}
                            className="font-serif font-bold text-lg text-brand-coffee hover:text-brand-caramel transition-colors"
                          >
                            {product.name}
                          </Link>
                          <span className="font-bold text-sm text-brand-caramelDark shrink-0">
                            {formatRupiah(product.price)}
                          </span>
                        </div>

                        <p className="text-xs text-brand-coffeeMuted leading-relaxed mb-4 line-clamp-3">
                          {product.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-3 mt-3 border-t border-brand-latte/40 px-1">
                      <div className="flex items-center gap-1 text-xs text-brand-coffee font-semibold">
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

                      <AddToCartButton
                        productId={product.id}
                        productName={product.name}
                        stock={product.stock}
                        isActive={product.is_active}
                      />
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}

          <div className="mt-10 text-center">
            <Link
              href="/catalog"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-brand-ivory border border-brand-latte text-xs font-bold text-brand-coffee hover:border-brand-caramel hover:bg-white transition-colors shadow-xs"
            >
              <span>Lihat Semua Katalog &amp; Filter</span>
              <ArrowRight className="w-3.5 h-3.5 text-brand-caramel" />
            </Link>
          </div>
        </div>
      </section>

      {/* Bento Grid Feature Section with Lottie Animations */}
      <section ref={bentoRef} className="py-16 bg-pattern">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-brand-caramel block mb-1">
                EXPERIENCE SILKY &amp; SIP
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-brand-coffee">
                Dari Dapur Artisan Hingga ke Meja Anda
              </h2>
            </div>
            <Link
              href="/ai-assistant"
              className="inline-flex items-center gap-2 text-xs font-bold text-brand-caramelDark hover:text-brand-coffee transition-colors"
            >
              <Bot className="w-4 h-4" />
              <span>Tanya AI Taste Architect</span>
            </Link>
          </div>

          {/* Balanced 6-column Bento Grid (2 flagship cards + 3 pillar cards) */}
          <div className="grid grid-cols-1 md:grid-cols-6 gap-5">
            {FEATURE_PILLARS.map((item) => {
              const FallbackIcon = item.icon;
              return (
                <Link
                  key={item.title}
                  href={item.href}
                  className={cn(
                    "gsap-feature-card group bg-white/95 rounded-3xl p-6 border border-brand-latte/60 shadow-soft hover:shadow-warm hover:-translate-y-1 transition-all flex flex-col justify-between",
                    item.featured ? "md:col-span-3" : "md:col-span-2"
                  )}
                >
                  <div
                    className={cn(
                      "flex gap-4",
                      item.featured ? "flex-col sm:flex-row sm:items-center" : "flex-col"
                    )}
                  >
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-brand-ivory to-brand-latte/50 border border-brand-latte/70 shadow-xs flex items-center justify-center shrink-0">
                      <LottiePlayer
                        src={item.lottie}
                        speed={0.55}
                        className="w-14 h-14"
                        ariaLabel={item.title}
                        fallback={<FallbackIcon className="w-7 h-7 text-brand-caramel" />}
                      />
                    </div>
                    <div>
                      <h3 className="font-serif font-bold text-lg text-brand-coffee mb-1.5 group-hover:text-brand-caramel transition-colors">
                        {item.title}
                      </h3>
                      <p className="text-xs text-brand-coffeeMuted leading-relaxed">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                  <div className="mt-5 pt-3.5 border-t border-brand-latte/40 flex items-center justify-between text-xs font-bold text-brand-caramelDark">
                    <span>{item.cta}</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Custom Treat Studio Teaser */}
      <section className="py-16 bg-brand-cream relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-gradient-to-br from-brand-coffee to-brand-coffeeLight rounded-[2.5rem] p-8 sm:p-12 lg:p-14 text-white relative shadow-2xl overflow-hidden">
            {/* Subtle ambient glow */}
            <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-brand-caramel/25 blur-3xl pointer-events-none" />
            <div className="absolute -bottom-24 -left-24 w-64 h-64 rounded-full bg-brand-amber/15 blur-3xl pointer-events-none" />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
              <div className="lg:col-span-7 space-y-4">
                <span className="inline-block px-3 py-1 bg-brand-caramel/90 backdrop-blur-md rounded-full text-xs font-bold tracking-widest uppercase text-white">
                  Interactive Studio
                </span>
                <h2 className="font-serif text-3xl sm:text-4xl font-bold leading-tight">
                  Craft Your Perfect Blend
                </h2>
                <p className="text-xs sm:text-sm text-brand-cream/85 max-w-lg leading-relaxed">
                  Pilih base <strong>Silky Pudding Caramel</strong> atau{" "}
                  <strong>Coffee Dalgona</strong>, atur tingkat kemanisan (Less Sweet /
                  Regular / Extra Sweet), dan tambahkan catatan topping spesial Anda.
                </p>
                <div className="pt-2 flex flex-wrap gap-3">
                  <Link
                    href="/custom"
                    className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-brand-caramel text-white font-bold text-xs hover:bg-brand-caramelLight transition-all shadow-warm"
                  >
                    <Wand2 className="w-4 h-4" />
                    <span>Buka Custom Studio</span>
                  </Link>
                  <Link
                    href="/ai-assistant"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white/10 border border-white/20 text-white font-bold text-xs hover:bg-white/20 transition-all"
                  >
                    <Bot className="w-4 h-4 text-brand-amber" />
                    <span>Konsultasi AI</span>
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-5">
                <div className="bg-white/10 backdrop-blur-md rounded-3xl p-6 border border-white/20 space-y-4">
                  <div className="text-center space-y-1">
                    <h4 className="font-serif font-bold text-lg text-white">
                      {settings.store_name} Artisanal Studio
                    </h4>
                    <p className="text-xs text-brand-cream/80 leading-relaxed">
                      Sesuaikan selera Anda berdasarkan menu resmi kami langsung ke keranjang.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left">
                    {products.slice(0, 2).map((p) => (
                      <Link
                        key={p.id}
                        href={`/catalog/${p.slug}`}
                        className="flex items-center gap-2.5 rounded-2xl bg-white/10 hover:bg-white/15 px-3 py-2.5 border border-white/15 transition-colors"
                      >
                        <img
                          src={p.image_url || "/images/silky_pudding_caramel.jpg"}
                          alt={p.name}
                          className="w-10 h-10 rounded-xl object-cover shrink-0 border border-white/20"
                        />
                        <div className="min-w-0">
                          <p className="text-[11px] font-bold text-white truncate">
                            {p.name}
                          </p>
                          <p className="text-[11px] text-brand-amber font-semibold">
                            {formatRupiah(p.price)}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
