import { CustomerShell } from "@/components/CustomerShell";
import { ProfileClient } from "@/components/ProfileClient";
import { requireCustomer } from "@/lib/supabase/auth";
import { getStoreSettings, getUserCartCount } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import type { Order } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const session = await requireCustomer("/profile");
  const [settings, cartCount, supabase] = await Promise.all([
    getStoreSettings(),
    getUserCartCount(session.userId),
    createClient(),
  ]);

  let recentOrders: Order[] = [];
  if (supabase) {
    const { data } = await supabase
      .from("orders")
      .select("*")
      .eq("user_id", session.userId)
      .order("created_at", { ascending: false })
      .limit(5);
    recentOrders = (data as Order[]) ?? [];
  }

  return (
    <CustomerShell profile={session.profile} settings={settings} cartCount={cartCount}>
      <ProfileClient profile={session.profile} recentOrders={recentOrders} />
    </CustomerShell>
  );
}
