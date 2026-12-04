import { AdminShell } from "@/components/AdminShell";
import { AdminCatalogClient } from "@/components/admin/AdminCatalogClient";
import { requireAdmin } from "@/lib/supabase/auth";
import { getCategories, getStoreSettings } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import type { Product } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminCatalogPage() {
  const session = await requireAdmin("/admin/catalog");
  const [settings, categories, supabase] = await Promise.all([
    getStoreSettings(),
    getCategories(),
    createClient(),
  ]);

  let products: Product[] = [];
  if (supabase) {
    const { data } = await supabase
      .from("products")
      .select("*, category:categories(*)")
      .order("created_at", { ascending: true });
    products = (data as Product[]) ?? [];
  }

  return (
    <AdminShell profile={session.profile} settings={settings}>
      <AdminCatalogClient initialProducts={products} categories={categories} />
    </AdminShell>
  );
}
