import { CustomerShell } from "@/components/CustomerShell";
import { CustomerOrdersClient } from "@/components/CustomerOrdersClient";
import { requireCustomer } from "@/lib/supabase/auth";
import { getStoreSettings, getUserCartCount } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import type { Order } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function CustomerOrdersPage() {
  const session = await requireCustomer("/orders");
  const [settings, cartCount, supabase] = await Promise.all([
    getStoreSettings(),
    getUserCartCount(session.userId),
    createClient(),
  ]);

  let orders: Order[] = [];
  if (supabase) {
    const { data } = await supabase
      .from("orders")
      .select("*, order_items(*)")
      .eq("user_id", session.userId)
      .order("created_at", { ascending: false });
    orders = (data as Order[]) ?? [];
  }

  return (
    <CustomerShell profile={session.profile} settings={settings} cartCount={cartCount}>
      <CustomerOrdersClient initialOrders={orders} settings={settings} />
    </CustomerShell>
  );
}
