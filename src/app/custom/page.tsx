import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { CustomerShell } from "@/components/CustomerShell";
import { CustomStudioClient } from "@/components/CustomStudioClient";
import {
  getActiveProductsWithRatings,
  getStoreSettings,
  getUserCartCount,
} from "@/lib/data";
import { getCurrentUserWithProfile } from "@/lib/supabase/auth";

export const dynamic = "force-dynamic";

export default async function CustomStudioPage() {
  const [session, settings, products] = await Promise.all([
    getCurrentUserWithProfile(),
    getStoreSettings(),
    getActiveProductsWithRatings(),
  ]);
  const cartCount = await getUserCartCount(session.userId);

  if (session.profile && session.profile.role === "customer") {
    return (
      <CustomerShell profile={session.profile} settings={settings} cartCount={cartCount}>
        <CustomStudioClient products={products} />
      </CustomerShell>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-brand-cream">
      <Navbar settings={settings} profile={session.profile} cartCount={cartCount} />
      <main className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <CustomStudioClient products={products} />
      </main>
      <Footer settings={settings} products={products} />
    </div>
  );
}
