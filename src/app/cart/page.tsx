import { CustomerShell } from "@/components/CustomerShell";
import { CartClient } from "@/components/CartClient";
import { requireCustomer } from "@/lib/supabase/auth";
import { getStoreSettings } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import type { CartItem } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function CartPage() {
  const session = await requireCustomer("/cart");
  const [settings, supabase] = await Promise.all([getStoreSettings(), createClient()]);

  let items: CartItem[] = [];
  if (supabase) {
    const { data: cart } = await supabase
      .from("carts")
      .select("id")
      .eq("user_id", session.userId)
      .maybeSingle();

    if (cart) {
      const { data: cartItems } = await supabase
        .from("cart_items")
        .select("*, product:products(*, category:categories(*))")
        .eq("cart_id", cart.id)
        .order("created_at", { ascending: true });
      items = (cartItems as CartItem[]) ?? [];
    }
  }

  const cartCount = items.reduce((s, i) => s + i.quantity, 0);

  return (
    <CustomerShell profile={session.profile} settings={settings} cartCount={cartCount}>
      <CartClient initialItems={items} settings={settings} />
    </CustomerShell>
  );
}
