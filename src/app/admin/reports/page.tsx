import { AdminShell } from "@/components/AdminShell";
import {
  AdminReportsClient,
  type ReportOrder,
} from "@/components/admin/AdminReportsClient";
import { requireAdmin } from "@/lib/supabase/auth";
import { getStoreSettings } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminReportsPage() {
  const session = await requireAdmin("/admin/reports");
  const [settings, supabase] = await Promise.all([
    getStoreSettings(),
    createClient(),
  ]);

  let verifiedOrders: ReportOrder[] = [];
  if (supabase) {
    const { data } = await supabase
      .from("orders")
      .select("*, order_items(*, product:products(category:categories(name)))")
      .eq("payment_status", "Berhasil")
      .order("created_at", { ascending: false });
    verifiedOrders = (data as unknown as ReportOrder[]) ?? [];
  }

  return (
    <AdminShell profile={session.profile} settings={settings}>
      <AdminReportsClient verifiedOrders={verifiedOrders} />
    </AdminShell>
  );
}
