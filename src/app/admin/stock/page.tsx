import { AdminShell } from "@/components/AdminShell";
import { AdminStockClient } from "@/components/admin/AdminStockClient";
import { requireAdmin } from "@/lib/supabase/auth";
import { getStoreSettings } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import type { Product, StockMovement } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminStockPage() {
  const session = await requireAdmin("/admin/stock");
  const [settings, supabase] = await Promise.all([
    getStoreSettings(),
    createClient(),
  ]);

  let products: Product[] = [];
  let movements: StockMovement[] = [];

  if (supabase) {
    const [{ data: prodRows }, { data: moveRows }] = await Promise.all([
      supabase.from("products").select("*").order("name", { ascending: true }),
      supabase
        .from("stock_movements")
        .select("*, product:products(id, name, stock)")
        .order("created_at", { ascending: false })
        .limit(50),
    ]);
    products = (prodRows as Product[]) ?? [];
    movements = (moveRows as StockMovement[]) ?? [];
  }

  return (
    <AdminShell profile={session.profile} settings={settings}>
      <AdminStockClient initialProducts={products} initialMovements={movements} />
    </AdminShell>
  );
}
