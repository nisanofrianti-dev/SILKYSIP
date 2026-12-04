import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { CustomerShell } from "@/components/CustomerShell";
import { CatalogBrowser } from "@/components/CatalogBrowser";
import {
  getActiveProductsWithRatings,
  getCategories,
  getStoreSettings,
  getUserCartCount,
} from "@/lib/data";
import { getCurrentUserWithProfile } from "@/lib/supabase/auth";

export const dynamic = "force-dynamic";

export default async function CatalogPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const [{ category }, session, settings, categories, products] = await Promise.all([
    searchParams,
    getCurrentUserWithProfile(),
    getStoreSettings(),
    getCategories(),
    getActiveProductsWithRatings(),
  ]);
  const cartCount = await getUserCartCount(session.userId);
  const initialCategory =
    category && categories.some((c) => c.slug === category) ? category : "all";

  if (session.profile && session.profile.role === "customer") {
    return (
      <CustomerShell profile={session.profile} settings={settings} cartCount={cartCount}>
        <CatalogBrowser
          products={products}
          categories={categories}
          settings={settings}
          initialCategory={initialCategory}
        />
      </CustomerShell>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-brand-cream">
      <Navbar settings={settings} profile={session.profile} cartCount={cartCount} />
      <main className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <CatalogBrowser
          products={products}
          categories={categories}
          settings={settings}
          initialCategory={initialCategory}
        />
      </main>
      <Footer settings={settings} products={products} />
    </div>
  );
}
