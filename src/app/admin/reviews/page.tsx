import { AdminShell } from "@/components/AdminShell";
import { AdminReviewsClient } from "@/components/admin/AdminReviewsClient";
import { requireAdmin } from "@/lib/supabase/auth";
import { getStoreSettings } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import type { Review } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminReviewsPage() {
  const session = await requireAdmin("/admin/reviews");
  const [settings, supabase] = await Promise.all([
    getStoreSettings(),
    createClient(),
  ]);

  let reviews: Review[] = [];
  if (supabase) {
    const { data } = await supabase
      .from("reviews")
      .select(
        "*, profile:profiles(id, full_name, avatar_url), product:products(id, name, slug, image_url)"
      )
      .order("created_at", { ascending: false });
    reviews = (data as Review[]) ?? [];
  }

  return (
    <AdminShell profile={session.profile} settings={settings}>
      <AdminReviewsClient initialReviews={reviews} />
    </AdminShell>
  );
}
