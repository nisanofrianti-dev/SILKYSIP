import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { CustomerShell } from "@/components/CustomerShell";
import { AiAssistantClient } from "@/components/AiAssistantClient";
import {
  getActiveProductsWithRatings,
  getStoreSettings,
  getUserCartCount,
} from "@/lib/data";
import { getCurrentUserWithProfile } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import type { AiConversation } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AiAssistantPage() {
  const [session, settings, products] = await Promise.all([
    getCurrentUserWithProfile(),
    getStoreSettings(),
    getActiveProductsWithRatings(),
  ]);
  const cartCount = await getUserCartCount(session.userId);

  let conversations: AiConversation[] = [];
  if (session.userId) {
    const supabase = await createClient();
    if (supabase) {
      const { data } = await supabase
        .from("ai_conversations")
        .select("*")
        .eq("user_id", session.userId)
        .order("created_at", { ascending: false });
      conversations = (data as AiConversation[]) ?? [];
    }
  }

  if (session.profile && session.profile.role === "customer") {
    return (
      <CustomerShell profile={session.profile} settings={settings} cartCount={cartCount}>
        <AiAssistantClient
          isAuthenticated={true}
          initialConversations={conversations}
        />
      </CustomerShell>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-brand-cream">
      <Navbar settings={settings} profile={session.profile} cartCount={cartCount} />
      <main className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <AiAssistantClient
          isAuthenticated={Boolean(session.userId)}
          initialConversations={conversations}
        />
      </main>
      <Footer settings={settings} products={products} />
    </div>
  );
}
