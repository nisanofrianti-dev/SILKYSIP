import { redirect } from "next/navigation";
import { CustomerShell } from "@/components/CustomerShell";
import { CheckoutClient } from "@/components/CheckoutClient";
import { requireCustomer } from "@/lib/supabase/auth";
import { getStoreSettings } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import type { CartItem } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const session = await requireCustomer("/checkout");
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
        .select("*, product:products(*)")
        .eq("cart_id", cart.id);
      items = (cartItems as CartItem[]) ?? [];
    }
  }

  if (items.length === 0) {
    redirect("/cart");
  }

  const cartCount = items.reduce((s, i) => s + i.quantity, 0);

  return (
    <CustomerShell profile={session.profile} settings={settings} cartCount={cartCount}>
      <CheckoutClient profile={session.profile} items={items} settings={settings} />
    </CustomerShell>
  );
}
