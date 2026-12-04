import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Star, CheckCircle2, XCircle } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { CustomerShell } from "@/components/CustomerShell";
import { AddToCartButton } from "@/components/AddToCartButton";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import {
  getActiveProductsWithRatings,
  getStoreSettings,
  getUserCartCount,
} from "@/lib/data";
import { getCurrentUserWithProfile } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { formatDateShort, formatRupiah } from "@/lib/utils";
import type { Review } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const [session, settings, products] = await Promise.all([
    getCurrentUserWithProfile(),
    getStoreSettings(),
    getActiveProductsWithRatings(),
  ]);

  const product = products.find((p) => p.slug === slug);
  if (!product) {
    notFound();
  }

  const cartCount = await getUserCartCount(session.userId);

  let reviews: Review[] = [];
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    if (supabase) {
      const { data } = await supabase
        .from("reviews")
        .select("*, profile:profiles(id, full_name, avatar_url)")
        .eq("product_id", product.id)
        .eq("is_visible", true)
        .order("created_at", { ascending: false });
      reviews = (data as Review[]) ?? [];
    }
  }

  const content = (
    <div className="space-y-8">
      <Link
        href="/catalog"
        className="inline-flex items-center gap-2 text-xs font-bold text-brand-coffeeMuted hover:text-brand-coffee"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Kembali ke Katalog</span>
      </Link>

      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-brand-latte/70 shadow-soft grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-6">
          <div className="relative aspect-[4/3] rounded-3xl overflow-hidden bg-brand-ivory border border-brand-latte">
            <img
              src={product.image_url || "/images/silky_pudding_caramel.jpg"}
              alt={product.name}
              className="w-full h-full object-cover"
            />
            {product.badge && (
              <span className="absolute top-4 left-4 px-3 py-1 rounded-full bg-white/95 text-xs font-bold text-brand-coffee shadow-sm">
                {product.badge}
              </span>
            )}
          </div>
        </div>

        <div className="lg:col-span-6 space-y-5">
          <div className="space-y-2">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-brand-caramel">
              {product.category?.name || "Signature Menu"}
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-brand-coffee">
              {product.name}
            </h1>
            <div className="flex flex-wrap items-center gap-4 pt-1">
              <span className="text-2xl font-bold text-brand-caramelDark">
                {formatRupiah(product.price)}
              </span>
              <div className="flex items-center gap-1.5 text-sm font-semibold text-brand-coffee">
                <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                <span>
                  {product.review_count && product.review_count > 0
                    ? product.avg_rating?.toFixed(1)
                    : "Belum ada rating"}
                </span>
                <span className="text-brand-coffeeMuted text-xs">
                  ({product.review_count ?? 0} ulasan)
                </span>
              </div>
            </div>
          </div>

          <p className="text-sm text-brand-coffeeMuted leading-relaxed">
            {product.description}
          </p>

          <div className="flex items-center gap-2 text-xs font-bold">
            {product.stock > 0 ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                <CheckCircle2 className="w-4 h-4" />
                <span>Tersedia ({product.stock} stok)</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-rose-50 text-rose-800 border border-rose-200">
                <XCircle className="w-4 h-4" />
                <span>Stok Habis</span>
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <AddToCartButton
              productId={product.id}
              productName={product.name}
              stock={product.stock}
              isActive={product.is_active}
              label="Tambah ke Keranjang"
              className="px-7 py-3.5 text-sm"
            />
            <WhatsAppButton
              whatsappNumber={settings.whatsapp_number}
              message={`Halo Admin ${settings.store_name}, saya ingin bertanya mengenai produk "${product.name}" (${formatRupiah(product.price)}).`}
              label="Tanya Produk via WhatsApp"
              variant="outline"
              className="px-6 py-3 text-xs"
            />
          </div>
        </div>
      </div>

      {/* Product Reviews */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-brand-latte/70 shadow-soft space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-xl font-bold text-brand-coffee">
            Ulasan Pelanggan ({reviews.length})
          </h2>
          <Link
            href="/reviews"
            className="text-xs font-bold text-brand-caramelDark hover:underline"
          >
            Tulis Ulasan
          </Link>
        </div>

        {reviews.length === 0 ? (
          <p className="text-xs text-brand-coffeeMuted">
            Belum ada ulasan untuk produk ini. Pelanggan yang telah menyelesaikan pesanan dapat memberikan ulasan.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {reviews.map((rev) => (
              <div
                key={rev.id}
                className="rounded-2xl bg-brand-cream/60 border border-brand-latte/60 p-4 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-brand-coffee">
                    {rev.profile?.full_name || "Pelanggan"}
                  </span>
                  <span className="text-[11px] text-brand-coffeeMuted">
                    {formatDateShort(rev.created_at)}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`w-3.5 h-3.5 ${
                        star <= rev.rating
                          ? "fill-amber-400 text-amber-400"
                          : "text-brand-latte"
                      }`}
                    />
                  ))}
                </div>
                <p className="text-xs text-brand-coffeeMuted leading-relaxed">{rev.comment}</p>
                {rev.image_url && (
                  <img
                    src={rev.image_url}
                    alt="Foto ulasan"
                    className="w-24 h-24 rounded-xl object-cover border border-brand-latte mt-2"
                  />
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  if (session.profile && session.profile.role === "customer") {
    return (
      <CustomerShell profile={session.profile} settings={settings} cartCount={cartCount}>
        {content}
      </CustomerShell>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-brand-cream">
      <Navbar settings={settings} profile={session.profile} cartCount={cartCount} />
      <main className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {content}
      </main>
      <Footer settings={settings} products={products} />
    </div>
  );
}
