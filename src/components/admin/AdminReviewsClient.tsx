"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Eye, EyeOff, Star } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Review } from "@/types/database";
import { cn, formatDateShort } from "@/lib/utils";
import { useToast } from "@/components/ToastProvider";

export function AdminReviewsClient({
  initialReviews,
}: {
  initialReviews: Review[];
}) {
  const router = useRouter();
  const toast = useToast();
  const [reviews, setReviews] = useState<Review[]>(initialReviews);

  const productStats = useMemo(() => {
    const map = new Map<string, { name: string; sum: number; count: number }>();
    for (const r of reviews) {
      const key = r.product_id;
      const name = r.product?.name || "Produk";
      const cur = map.get(key) ?? { name, sum: 0, count: 0 };
      cur.sum += r.rating;
      cur.count += 1;
      map.set(key, cur);
    }
    return Array.from(map.values()).map((v) => ({
      name: v.name,
      avg: Number((v.sum / v.count).toFixed(1)),
      count: v.count,
    }));
  }, [reviews]);

  async function toggleVisibility(review: Review) {
    const supabase = createClient();
    if (!supabase) return;

    const nextVisible = !review.is_visible;
    const { error } = await supabase
      .from("reviews")
      .update({ is_visible: nextVisible })
      .eq("id", review.id);

    if (error) {
      toast.error("Gagal mengubah status ulasan", error.message);
      return;
    }

    setReviews((prev) =>
      prev.map((r) => (r.id === review.id ? { ...r, is_visible: nextVisible } : r))
    );
    toast.success(nextVisible ? "Ulasan ditampilkan" : "Ulasan disembunyikan");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div>
        <span className="text-[11px] font-bold uppercase tracking-wider text-brand-caramel">
          Moderasi &amp; Rating
        </span>
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-brand-coffee">
          Kelola Ulasan Pelanggan
        </h1>
      </div>

      {/* Product Rating Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {productStats.length === 0 ? (
          <div className="sm:col-span-3 bg-white rounded-3xl p-6 border border-brand-latte/70 text-xs text-brand-coffeeMuted">
            Belum ada statistik rating produk.
          </div>
        ) : (
          productStats.map((st) => (
            <div
              key={st.name}
              className="bg-white rounded-3xl p-5 border border-brand-latte/70 shadow-soft flex items-center justify-between"
            >
              <div>
                <p className="font-serif text-base font-bold text-brand-coffee">
                  {st.name}
                </p>
                <p className="text-xs text-brand-coffeeMuted">{st.count} ulasan</p>
              </div>
              <div className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-amber-50 text-amber-800 text-xs font-bold">
                <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                <span>{st.avg}</span>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Reviews List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {reviews.length === 0 ? (
          <div className="md:col-span-2 bg-white rounded-3xl p-10 border border-brand-latte/70 text-center text-xs text-brand-coffeeMuted">
            Belum ada ulasan dari pelanggan.
          </div>
        ) : (
          reviews.map((rev) => (
            <div
              key={rev.id}
              className={cn(
                "bg-white rounded-3xl p-5 border shadow-soft space-y-3",
                rev.is_visible ? "border-brand-latte/70" : "border-rose-200 bg-rose-50/30"
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-brand-coffee">
                    {rev.profile?.full_name || "Pelanggan"}
                  </p>
                  <p className="text-xs font-semibold text-brand-caramelDark">
                    {rev.product?.name || "Produk"} • {formatDateShort(rev.created_at)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => toggleVisibility(rev)}
                  className={cn(
                    "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer",
                    rev.is_visible
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-rose-100 text-rose-800"
                  )}
                >
                  {rev.is_visible ? (
                    <>
                      <Eye className="w-3.5 h-3.5" />
                      <span>Tampil</span>
                    </>
                  ) : (
                    <>
                      <EyeOff className="w-3.5 h-3.5" />
                      <span>Disembunyikan</span>
                    </>
                  )}
                </button>
              </div>

              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star
                    key={s}
                    className={`w-3.5 h-3.5 ${
                      s <= rev.rating
                        ? "fill-amber-400 text-amber-400"
                        : "text-brand-latte"
                    }`}
                  />
                ))}
              </div>

              <p className="text-xs text-brand-coffeeMuted leading-relaxed">
                {rev.comment}
              </p>

              {rev.image_url && (
                <img
                  src={rev.image_url}
                  alt="Foto ulasan"
                  className="w-24 h-24 rounded-xl object-cover border border-brand-latte"
                />
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
