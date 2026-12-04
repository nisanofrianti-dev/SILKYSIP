import Link from "next/link";
import {
  ArrowRight,
  Bot,
  ShoppingBag,
  Sparkles,
  Star,
  Clock,
  Store,
  Truck,
} from "lucide-react";
import { CustomerShell } from "@/components/CustomerShell";
import { AddToCartButton } from "@/components/AddToCartButton";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { requireCustomer } from "@/lib/supabase/auth";
import {
  getActiveProductsWithRatings,
  getCategories,
  getStoreSettings,
  getUserCartCount,
} from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import {
  formatDateShort,
  formatRupiah,
  getOrderStatusColor,
  getPaymentStatusColor,
} from "@/lib/utils";
import type { Order } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function CustomerDashboardPage() {
  const session = await requireCustomer("/dashboard");
  const [settings, categories, products, cartCount, supabase] = await Promise.all([
    getStoreSettings(),
    getCategories(),
    getActiveProductsWithRatings(),
    getUserCartCount(session.userId),
    createClient(),
  ]);

  let orders: Order[] = [];
  const salesMap = new Map<string, number>();

  if (supabase) {
    const [{ data: userOrders }, { data: completedOrderItems }] = await Promise.all([
      supabase
        .from("orders")
        .select("*")
        .eq("user_id", session.userId)
        .order("created_at", { ascending: false })
        .limit(8),
      supabase
        .from("order_items")
        .select("product_id, quantity, order:orders!inner(payment_status)")
        .eq("order.payment_status", "Berhasil"),
    ]);

    orders = (userOrders as Order[]) ?? [];

    for (const item of completedOrderItems ?? []) {
      if (item.product_id) {
        salesMap.set(
          item.product_id,
          (salesMap.get(item.product_id) ?? 0) + (item.quantity || 0)
        );
      }
    }
  }

  const activeOrders = orders.filter(
    (o) => !["Selesai", "Dibatalkan"].includes(o.order_status)
  );
  const recentOrders = orders.slice(0, 4);

  const featuredProducts = products.filter((p) => p.is_featured).slice(0, 3);
  const bestSellerProducts = [...products]
    .sort((a, b) => (salesMap.get(b.id) ?? 0) - (salesMap.get(a.id) ?? 0))
    .slice(0, 3);
  const recommendedProducts = products.slice(0, 3);

  return (
    <CustomerShell profile={session.profile} settings={settings} cartCount={cartCount}>
      <div className="space-y-6">
        {/* Bento Row 1: Welcome + Promo + Shortcuts */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 bg-gradient-to-br from-brand-coffee to-brand-coffeeLight text-white rounded-3xl p-6 sm:p-8 shadow-warm flex flex-col justify-between gap-6">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-caramel/90 text-[11px] font-bold uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Selamat Datang</span>
              </span>
              <h1 className="font-serif text-2xl sm:text-3xl font-bold leading-snug">
                Halo, {session.profile.full_name || "Sobat Silky & Sip"}!
              </h1>
              <p className="text-xs sm:text-sm text-brand-cream/80 max-w-xl leading-relaxed">
                {settings.promo_text}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/catalog"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-brand-caramel text-white text-xs font-bold hover:bg-brand-caramelLight transition-colors"
              >
                <Store className="w-4 h-4" />
                <span>Jelajahi Katalog</span>
              </Link>
              <Link
                href="/ai-assistant"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/10 border border-white/20 text-white text-xs font-bold hover:bg-white/20 transition-colors"
              >
                <Bot className="w-4 h-4 text-brand-amber" />
                <span>Tanya AI Taste Architect</span>
              </Link>
              <WhatsAppButton
                whatsappNumber={settings.whatsapp_number}
                message={`Halo Admin ${settings.store_name}, saya ${session.profile.full_name} ingin berkonsultasi mengenai pesanan.`}
                label="WhatsApp Admin"
                variant="subtle"
                className="bg-white/10 border-white/20 text-white hover:bg-white/20"
              />
            </div>
          </div>

          {/* Active Orders Summary Bento Card */}
          <div className="lg:col-span-4 bg-white rounded-3xl p-6 border border-brand-latte/70 shadow-soft flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-brand-caramel">
                  Pesanan Aktif
                </p>
                <h2 className="font-serif text-2xl font-bold text-brand-coffee">
                  {activeOrders.length} Pesanan
                </h2>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-brand-ivory flex items-center justify-center text-brand-caramel">
                <Truck className="w-5 h-5" />
              </div>
            </div>

            {activeOrders.length > 0 ? (
              <div className="space-y-2.5">
                {activeOrders.slice(0, 2).map((order) => (
                  <Link
                    key={order.id}
                    href={
                      order.payment_status === "Menunggu Pembayaran" ||
                      order.payment_status === "Ditolak"
                        ? `/payment/${order.id}`
                        : `/shipping/${order.id}`
                    }
                    className="block rounded-2xl bg-brand-cream/70 border border-brand-latte/60 p-3 hover:border-brand-caramel transition-colors"
                  >
                    <div className="flex items-center justify-between text-xs font-bold text-brand-coffee">
                      <span>{order.order_number}</span>
                      <span className="text-brand-caramelDark">
                        {formatRupiah(order.total)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between mt-1.5">
                      {order.payment_status === "Ditolak" &&
                      order.order_status !== "Dibatalkan" ? (
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getPaymentStatusColor(
                            "Ditolak"
                          )}`}
                        >
                          Pembayaran Ditolak
                        </span>
                      ) : (
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getOrderStatusColor(
                            order.order_status
                          )}`}
                        >
                          {order.order_status}
                        </span>
                      )}
                      <span className="text-[10px] text-brand-coffeeMuted">
                        Lihat Detail →
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-xs text-brand-coffeeMuted leading-relaxed">
                Belum ada pesanan aktif saat ini. Yuk pilih menu silky pudding atau dalgona favorit Anda!
              </p>
            )}

            <Link
              href="/orders"
              className="inline-flex items-center justify-between text-xs font-bold text-brand-caramelDark hover:underline pt-2 border-t border-brand-latte/40"
            >
              <span>Kelola Semua Pemesanan</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Bento Row 2: Categories */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/catalog?category=${cat.slug}`}
              className="bg-white rounded-2xl p-5 border border-brand-latte/70 shadow-soft hover:border-brand-caramel transition-all group"
            >
              <div className="flex items-center justify-between mb-1.5">
                <h3 className="font-serif text-base font-bold text-brand-coffee group-hover:text-brand-caramel transition-colors">
                  {cat.name}
                </h3>
                <ArrowRight className="w-4 h-4 text-brand-caramel group-hover:translate-x-1 transition-transform" />
              </div>
              <p className="text-xs text-brand-coffeeMuted line-clamp-2">{cat.description}</p>
            </Link>
          ))}
        </div>

        {/* Bento Row 3: Produk Unggulan & Best Seller */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 bg-white rounded-3xl p-6 border border-brand-latte/70 shadow-soft space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-brand-caramel">
                  Pilihan Utama
                </span>
                <h2 className="font-serif text-xl font-bold text-brand-coffee">
                  Produk Unggulan &amp; Best Seller
                </h2>
              </div>
              <Link
                href="/catalog"
                className="text-xs font-bold text-brand-caramelDark hover:underline"
              >
                Lihat Katalog →
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {(featuredProducts.length > 0 ? featuredProducts : bestSellerProducts).map(
                (product) => (
                  <div
                    key={product.id}
                    className="rounded-2xl border border-brand-latte/60 bg-brand-cream/40 p-3 flex flex-col justify-between"
                  >
                    <div>
                      <Link
                        href={`/catalog/${product.slug}`}
                        className="block aspect-[4/3] rounded-xl overflow-hidden bg-brand-ivory mb-2.5"
                      >
                        <img
                          src={product.image_url || "/images/silky_pudding_caramel.jpg"}
                          alt={product.name}
                          className="w-full h-full object-cover"
                        />
                      </Link>
                      <h3 className="font-serif text-sm font-bold text-brand-coffee truncate">
                        {product.name}
                      </h3>
                      <div className="flex items-center justify-between mt-1">
                        <span className="text-xs font-bold text-brand-caramelDark">
                          {formatRupiah(product.price)}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] text-brand-coffeeMuted">
                          <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                          {product.review_count ? product.avg_rating?.toFixed(1) : "Baru"}
                        </span>
                      </div>
                    </div>

                    <div className="mt-3">
                      <AddToCartButton
                        productId={product.id}
                        productName={product.name}
                        stock={product.stock}
                        isActive={product.is_active}
                        className="w-full"
                      />
                    </div>
                  </div>
                )
              )}
            </div>
          </div>

          {/* Rekomendasi & Riwayat Transaksi Terbaru */}
          <div className="lg:col-span-4 space-y-5">
            <div className="bg-white rounded-3xl p-6 border border-brand-latte/70 shadow-soft space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-lg font-bold text-brand-coffee">
                  Riwayat Transaksi
                </h2>
                <Clock className="w-4 h-4 text-brand-caramel" />
              </div>

              {recentOrders.length === 0 ? (
                <div className="rounded-2xl bg-brand-cream/60 p-4 text-center space-y-2">
                  <ShoppingBag className="w-6 h-6 mx-auto text-brand-caramel" />
                  <p className="text-xs text-brand-coffeeMuted">
                    Anda belum memiliki riwayat transaksi.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {recentOrders.map((order) => {
                    const isCancelled = order.order_status === "Dibatalkan";
                    return (
                      <Link
                        key={order.id}
                        href={isCancelled ? "/orders" : `/payment/${order.id}`}
                        className={`block rounded-2xl border p-3 transition-colors ${
                          isCancelled
                            ? "border-rose-200 bg-rose-50/40 hover:border-rose-300"
                            : "border-brand-latte/50 hover:border-brand-caramel"
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs font-bold text-brand-coffee">
                          <span className={isCancelled ? "line-through text-brand-coffeeMuted" : ""}>
                            {order.order_number}
                          </span>
                          <span className={isCancelled ? "text-brand-coffeeMuted" : ""}>
                            {formatRupiah(order.total)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between mt-1.5 text-[10px]">
                          <span className="text-brand-coffeeMuted">
                            {formatDateShort(order.created_at)}
                          </span>
                          {isCancelled ? (
                            <span
                              className={`px-2 py-0.5 rounded-full font-bold border ${getOrderStatusColor(
                                order.order_status
                              )}`}
                            >
                              Dibatalkan
                            </span>
                          ) : (
                            <span
                              className={`px-2 py-0.5 rounded-full font-bold border ${getPaymentStatusColor(
                                order.payment_status
                              )}`}
                            >
                              {order.payment_status}
                            </span>
                          )}
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="bg-brand-ivory rounded-3xl p-5 border border-brand-latte space-y-3">
              <h3 className="font-serif text-base font-bold text-brand-coffee">
                Rekomendasi Untuk Anda
              </h3>
              <div className="space-y-2">
                {recommendedProducts.map((p) => (
                  <Link
                    key={p.id}
                    href={`/catalog/${p.slug}`}
                    className="flex items-center justify-between bg-white rounded-2xl p-2.5 border border-brand-latte/50 hover:border-brand-caramel transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={p.image_url || "/images/silky_pudding_caramel.jpg"}
                        alt={p.name}
                        className="w-10 h-10 rounded-xl object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-brand-coffee truncate">{p.name}</p>
                        <p className="text-[11px] text-brand-caramelDark font-semibold">
                          {formatRupiah(p.price)}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-brand-coffeeMuted shrink-0" />
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </CustomerShell>
  );
}
