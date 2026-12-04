import { AdminShell } from "@/components/AdminShell";
import { AdminShippingClient } from "@/components/admin/AdminShippingClient";
import { requireAdmin } from "@/lib/supabase/auth";
import { getStoreSettings } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import type { Order, Shipment } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminShippingPage() {
  const session = await requireAdmin("/admin/shipping");
  const [settings, supabase] = await Promise.all([
    getStoreSettings(),
    createClient(),
  ]);

  let orders: (Omit<Order, "shipments"> & { shipments?: Shipment | Shipment[] | null })[] = [];
  if (supabase) {
    const { data } = await supabase
      .from("orders")
      .select("*, shipments(*)")
      .eq("payment_status", "Berhasil")
      .order("created_at", { ascending: false });
    orders =
      (data as (Omit<Order, "shipments"> & { shipments?: Shipment | Shipment[] | null })[]) ??
      [];
  }

  return (
    <AdminShell profile={session.profile} settings={settings}>
      <AdminShippingClient initialOrders={orders} />
    </AdminShell>
  );
}
