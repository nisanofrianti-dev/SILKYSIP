import { AdminShell } from "@/components/AdminShell";
import { AdminOrdersClient } from "@/components/admin/AdminOrdersClient";
import { requireAdmin } from "@/lib/supabase/auth";
import { getStoreSettings } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import type { Order } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage() {
  const session = await requireAdmin("/admin/orders");
  const [settings, supabase] = await Promise.all([
    getStoreSettings(),
    createClient(),
  ]);

  let orders: Order[] = [];
  if (supabase) {
    const { data } = await supabase
      .from("orders")
      .select("*, order_items(*)")
      .order("created_at", { ascending: false });
    orders = (data as Order[]) ?? [];
  }

  return (
    <AdminShell profile={session.profile} settings={settings}>
      <AdminOrdersClient initialOrders={orders} />
    </AdminShell>
  );
}
