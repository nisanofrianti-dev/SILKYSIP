import { CustomerShell } from "@/components/CustomerShell";
import { ReviewsClient, type EligibleReviewItem } from "@/components/ReviewsClient";
import { requireCustomer } from "@/lib/supabase/auth";
import { getStoreSettings, getUserCartCount } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import type { Order, Review } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function ReviewsPage() {
  const session = await requireCustomer("/reviews");
  const [settings, cartCount, supabase] = await Promise.all([
    getStoreSettings(),
    getUserCartCount(session.userId),
    createClient(),
  ]);

  const eligibleItems: EligibleReviewItem[] = [];
  let publicReviews: Review[] = [];

  if (supabase) {
    const [{ data: completedOrders }, { data: myReviews }, { data: allReviews }] =
      await Promise.all([
        supabase
          .from("orders")
          .select("id, order_number, order_items(product_id, product_name)")
          .eq("user_id", session.userId)
          .eq("order_status", "Selesai")
          .order("created_at", { ascending: false }),
        supabase.from("reviews").select("*").eq("user_id", session.userId),
        supabase
          .from("reviews")
          .select(
            "*, profile:profiles(id, full_name, avatar_url), product:products(id, name, slug, image_url)"
          )
          .eq("is_visible", true)
          .order("created_at", { ascending: false })
          .limit(24),
      ]);

    const myReviewMap = new Map<string, Review>();
    for (const r of (myReviews as Review[]) ?? []) {
      myReviewMap.set(`${r.order_id}__${r.product_id}`, r);
    }

    for (const order of (completedOrders as unknown as Order[]) ?? []) {
      for (const item of order.order_items ?? []) {
        if (!item.product_id) continue;
        eligibleItems.push({
          orderId: order.id,
          orderNumber: order.order_number,
          productId: item.product_id,
          productName: item.product_name,
          existingReview: myReviewMap.get(`${order.id}__${item.product_id}`),
        });
      }
    }

    publicReviews = (allReviews as Review[]) ?? [];
  }

  return (
    <CustomerShell profile={session.profile} settings={settings} cartCount={cartCount}>
      <ReviewsClient
        userId={session.userId}
        eligibleItems={eligibleItems}
        publicReviews={publicReviews}
      />
    </CustomerShell>
  );
}
