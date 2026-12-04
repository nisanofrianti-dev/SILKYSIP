import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { Category, Product, StoreSettings } from "@/types/database";

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  id: "default",
  store_name: "SILKY & SIP",
  whatsapp_number: "",
  qris_image_url: "",
  logo_url: "",
  shipping_cost: 10000,
  minimum_stock_default: 5,
  promo_text:
    "Dapatkan Potongan Rp 4.000 untuk Morning Indulgence Bundle & Gratis Ongkir min. belanja Rp 35.000!",
  store_info:
    "Perpaduan lembut silky caramel pudding dan kesegaran whipped coffee dalgona artisan. Dirancang untuk momen nyaman dan memanjakan lidah Anda.",
  updated_at: new Date().toISOString(),
};

/**
 * Fallback katalog awal hanya digunakan saat env Supabase belum dikonfigurasi.
 * Harga mengikuti katalog referensi: Rp 10.000, Rp 15.000, Rp 23.000.
 */
const FALLBACK_CATEGORIES: Category[] = [
  {
    id: "cat-puddings",
    name: "Silky Puddings",
    slug: "silky-puddings",
    description: "Puding sutra vanilla bean lembut dengan saus karamel artisan buatan sendiri.",
  },
  {
    id: "cat-dalgona",
    name: "Dalgona & Brews",
    slug: "dalgona-brews",
    description: "Kopi dalgona kocok tangan berpadu susu segar dingin yang creamy.",
  },
  {
    id: "cat-bundles",
    name: "Bundles",
    slug: "bundles",
    description: "Paket hemat pasangan sempurna silky pudding dan coffee dalgona.",
  },
];

const FALLBACK_PRODUCTS: Product[] = [
  {
    id: "prod-dalgona",
    category_id: "cat-dalgona",
    name: "Coffee Dalgona",
    slug: "coffee-dalgona",
    description:
      "Rich, whipped coffee foam sitting atop chilled fresh milk with an optional touch of vanilla syrup.",
    price: 15000,
    image_url: "/images/coffee_dalgona.jpg",
    stock: 50,
    minimum_stock: 5,
    is_active: true,
    is_featured: true,
    badge: "Staff Pick",
    created_at: new Date().toISOString(),
    category: FALLBACK_CATEGORIES[1],
    avg_rating: 0,
    review_count: 0,
  },
  {
    id: "prod-pudding",
    category_id: "cat-puddings",
    name: "Silky Pudding Caramel",
    slug: "silky-pudding-caramel",
    description:
      "Melt-in-your-mouth vanilla bean pudding layered with our signature house-made artisanal salted caramel.",
    price: 10000,
    image_url: "/images/silky_pudding_caramel.jpg",
    stock: 50,
    minimum_stock: 5,
    is_active: true,
    is_featured: true,
    badge: "Best Seller",
    created_at: new Date().toISOString(),
    category: FALLBACK_CATEGORIES[0],
    avg_rating: 0,
    review_count: 0,
  },
  {
    id: "prod-bundle",
    category_id: "cat-bundles",
    name: "Bundling Package",
    slug: "bundling-package",
    description:
      "The ultimate pairing: One Silky Pudding Caramel and one refreshing Coffee Dalgona for the perfect afternoon break.",
    price: 23000,
    image_url: "/images/cand_bundle2.jpg",
    stock: 30,
    minimum_stock: 5,
    is_active: true,
    is_featured: true,
    badge: "Hemat Rp 2.000",
    created_at: new Date().toISOString(),
    category: FALLBACK_CATEGORIES[2],
    avg_rating: 0,
    review_count: 0,
  },
];

export async function getStoreSettings(): Promise<StoreSettings> {
  if (!isSupabaseConfigured()) {
    return DEFAULT_STORE_SETTINGS;
  }

  const supabase = await createClient();
  if (!supabase) return DEFAULT_STORE_SETTINGS;

  const { data, error } = await supabase
    .from("store_settings")
    .select("*")
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error || !data) {
    return DEFAULT_STORE_SETTINGS;
  }

  return data as StoreSettings;
}

export async function getCategories(): Promise<Category[]> {
  if (!isSupabaseConfigured()) {
    return FALLBACK_CATEGORIES;
  }
  const supabase = await createClient();
  if (!supabase) return FALLBACK_CATEGORIES;

  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .order("name", { ascending: true });

  if (error || !data) {
    return FALLBACK_CATEGORIES;
  }

  return data as Category[];
}

export async function getActiveProductsWithRatings(): Promise<Product[]> {
  if (!isSupabaseConfigured()) {
    return FALLBACK_PRODUCTS;
  }

  const supabase = await createClient();
  if (!supabase) return FALLBACK_PRODUCTS;

  const [{ data: products, error: prodError }, { data: reviews }] = await Promise.all([
    supabase
      .from("products")
      .select("*, category:categories(*)")
      .eq("is_active", true)
      .order("is_featured", { ascending: false })
      .order("created_at", { ascending: true }),
    supabase.from("reviews").select("product_id, rating").eq("is_visible", true),
  ]);

  if (prodError || !products) {
    return FALLBACK_PRODUCTS;
  }

  const ratingMap = new Map<string, { sum: number; count: number }>();
  for (const r of reviews ?? []) {
    const entry = ratingMap.get(r.product_id) ?? { sum: 0, count: 0 };
    entry.sum += r.rating;
    entry.count += 1;
    ratingMap.set(r.product_id, entry);
  }

  return (products as Product[]).map((p) => {
    const stats = ratingMap.get(p.id);
    return {
      ...p,
      avg_rating: stats ? Number((stats.sum / stats.count).toFixed(1)) : 0,
      review_count: stats ? stats.count : 0,
    };
  });
}

export async function getUserCartCount(userId: string | null): Promise<number> {
  if (!userId || !isSupabaseConfigured()) return 0;
  const supabase = await createClient();
  if (!supabase) return 0;

  const { data: cart, error: cartError } = await supabase
    .from("carts")
    .select("id")
    .eq("user_id", userId)
    .maybeSingle();

  if (cartError || !cart) return 0;

  const { data: items, error: itemsError } = await supabase
    .from("cart_items")
    .select("quantity")
    .eq("cart_id", cart.id);

  if (itemsError || !items) return 0;

  return items.reduce((sum, item) => sum + (item.quantity || 0), 0);
}
