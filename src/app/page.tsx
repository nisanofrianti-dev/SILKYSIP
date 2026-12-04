import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { HomeShowcase } from "@/components/HomeShowcase";
import {
  getActiveProductsWithRatings,
  getCategories,
  getStoreSettings,
  getUserCartCount,
} from "@/lib/data";
import { getCurrentUserWithProfile } from "@/lib/supabase/auth";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [session, settings, categories, products] = await Promise.all([
    getCurrentUserWithProfile(),
    getStoreSettings(),
    getCategories(),
    getActiveProductsWithRatings(),
  ]);

  const cartCount = await getUserCartCount(session.userId);

  return (
    <div className="min-h-screen flex flex-col bg-brand-cream">
      <Navbar settings={settings} profile={session.profile} cartCount={cartCount} />
      <main className="flex-grow">
        <HomeShowcase products={products} categories={categories} settings={settings} />
      </main>
      <Footer settings={settings} products={products} />
    </div>
  );
}
