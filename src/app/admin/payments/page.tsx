import { AdminShell } from "@/components/AdminShell";
import { AdminPaymentsClient } from "@/components/admin/AdminPaymentsClient";
import { requireAdmin } from "@/lib/supabase/auth";
import { getStoreSettings } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import type { Payment } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminPaymentsPage() {
  const session = await requireAdmin("/admin/payments");
  const [settings, supabase] = await Promise.all([
    getStoreSettings(),
    createClient(),
  ]);

  let payments: Payment[] = [];
  if (supabase) {
    const { data } = await supabase
      .from("payments")
      .select("*, order:orders(id, order_number, recipient_name, total, order_status)")
      .order("created_at", { ascending: false });
    payments = (data as Payment[]) ?? [];
  }

  return (
    <AdminShell profile={session.profile} settings={settings}>
      <AdminPaymentsClient initialPayments={payments} />
    </AdminShell>
  );
}
