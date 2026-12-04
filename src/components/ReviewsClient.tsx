"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Star, Loader2, Edit3, Image as ImageIcon } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Review } from "@/types/database";
import { formatDateShort } from "@/lib/utils";
import { useToast } from "./ToastProvider";

export interface EligibleReviewItem {
  orderId: string;
  orderNumber: string;
  productId: string;
  productName: string;
  existingReview?: Review;
}

interface ReviewsClientProps {
  userId: string;
  eligibleItems: EligibleReviewItem[];
  publicReviews: Review[];
}

export function ReviewsClient({
  userId,
  eligibleItems,
  publicReviews,
}: ReviewsClientProps) {
  const router = useRouter();
  const toast = useToast();

  const [selectedKey, setSelectedKey] = useState<string>(
    eligibleItems[0]
      ? `${eligibleItems[0].orderId}__${eligibleItems[0].productId}`
      : ""
  );

  const selectedItem =
    eligibleItems.find(
      (it) => `${it.orderId}__${it.productId}` === selectedKey
    ) ?? null;

  const [rating, setRating] = useState<number>(
    selectedItem?.existingReview?.rating ?? 5
  );
  const [comment, setComment] = useState<string>(
    selectedItem?.existingReview?.comment ?? ""
  );
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  function handleSelectChange(nextKey: string) {
    setSelectedKey(nextKey);
    const found = eligibleItems.find(
      (it) => `${it.orderId}__${it.productId}` === nextKey
    );
    setRating(found?.existingReview?.rating ?? 5);
    setComment(found?.existingReview?.comment ?? "");
    setFile(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedItem) return;

    const supabase = createClient();
    if (!supabase) {
      toast.error("Supabase belum dikonfigurasi");
      return;
    }

    setSaving(true);
    try {
      let imageUrl = selectedItem.existingReview?.image_url || "";

      if (file) {
        const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
        const path = `${userId}/${selectedItem.orderId}-${selectedItem.productId}-${Date.now()}.${ext}`;
        const { error: uploadErr } = await supabase.storage
          .from("review-images")
          .upload(path, file, { upsert: true });

        if (uploadErr) {
          toast.error("Gagal mengunggah foto ulasan", uploadErr.message);
          return;
        }
        const { data: pub } = supabase.storage
          .from("review-images")
          .getPublicUrl(path);
        imageUrl = pub.publicUrl;
      }

      if (selectedItem.existingReview) {
        const { error } = await supabase
          .from("reviews")
          .update({
            rating,
            comment: comment.trim(),
            image_url: imageUrl,
          })
          .eq("id", selectedItem.existingReview.id)
          .eq("user_id", userId);

        if (error) {
          toast.error("Gagal memperbarui ulasan", error.message);
          return;
        }
        toast.success("Ulasan berhasil diperbarui!");
      } else {
        const { error } = await supabase.from("reviews").insert({
          user_id: userId,
          product_id: selectedItem.productId,
          order_id: selectedItem.orderId,
          rating,
          comment: comment.trim(),
          image_url: imageUrl,
        });

        if (error) {
          toast.error("Gagal mengirim ulasan", error.message);
          return;
        }
        toast.success("Terima kasih atas ulasan Anda!");
      }

      setFile(null);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <span className="text-[11px] font-bold uppercase tracking-wider text-brand-caramel">
          Ulasan Pelanggan
        </span>
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-brand-coffee">
          Bagikan Pengalaman Rasa Anda
        </h1>
      </div>

      {/* Review Form for Completed Orders */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-brand-latte/70 shadow-soft space-y-5">
        <h2 className="font-serif text-xl font-bold text-brand-coffee">
          Tulis atau Edit Ulasan
        </h2>

        {eligibleItems.length === 0 ? (
          <div className="rounded-2xl bg-brand-ivory p-5 text-xs text-brand-coffeeMuted leading-relaxed">
            Hanya pelanggan yang telah menyelesaikan pembelian (status pesanan{" "}
            <strong>Selesai</strong>) yang dapat memberikan ulasan produk.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-brand-coffee mb-1.5">
                Pilih Produk dari Pesanan Selesai
              </label>
              <select
                value={selectedKey}
                onChange={(e) => handleSelectChange(e.target.value)}
                className="w-full rounded-2xl border border-brand-latte bg-brand-cream/50 px-4 py-3 text-sm text-brand-coffee focus:outline-none focus:border-brand-caramel"
              >
                {eligibleItems.map((it) => {
                  const k = `${it.orderId}__${it.productId}`;
                  return (
                    <option key={k} value={k}>
                      {it.productName} ({it.orderNumber}){" "}
                      {it.existingReview ? "— Sudah diulas (Edit)" : "— Belum diulas"}
                    </option>
                  );
                })}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-brand-coffee mb-2">
                Rating (1–5 Bintang)
              </label>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setRating(s)}
                    className="p-1.5 rounded-xl hover:bg-brand-ivory transition-colors cursor-pointer"
                  >
                    <Star
                      className={`w-7 h-7 ${
                        s <= rating
                          ? "fill-amber-400 text-amber-400"
                          : "text-brand-latte"
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-brand-coffee mb-1.5">
                Ulasan Produk
              </label>
              <textarea
                required
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Ceritakan kelezatan silky pudding atau kesegaran coffee dalgona..."
                className="w-full rounded-2xl border border-brand-latte bg-brand-cream/50 px-4 py-3 text-sm focus:outline-none focus:border-brand-caramel"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-brand-coffee mb-1.5">
                Foto Produk (Opsional)
              </label>
              <div className="flex items-center gap-3">
                <ImageIcon className="w-5 h-5 text-brand-caramel shrink-0" />
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                  className="w-full rounded-2xl border border-brand-latte bg-brand-cream/50 px-4 py-2.5 text-xs file:mr-3 file:rounded-full file:border-0 file:bg-brand-coffee file:px-4 file:py-1 file:text-xs file:font-bold file:text-white"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-full bg-brand-coffee text-white px-7 py-3 text-xs font-bold hover:bg-brand-coffeeLight transition-colors cursor-pointer disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Edit3 className="w-4 h-4" />
              )}
              <span>
                {selectedItem?.existingReview ? "Perbarui Ulasan" : "Kirim Ulasan"}
              </span>
            </button>
          </form>
        )}
      </div>

      {/* Community Visible Reviews */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-brand-latte/70 shadow-soft space-y-5">
        <h2 className="font-serif text-xl font-bold text-brand-coffee">
          Ulasan Pelanggan Lainnya ({publicReviews.length})
        </h2>

        {publicReviews.length === 0 ? (
          <p className="text-xs text-brand-coffeeMuted">
            Belum ada ulasan yang dipublikasikan.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {publicReviews.map((rev) => (
              <div
                key={rev.id}
                className="rounded-2xl bg-brand-cream/60 border border-brand-latte/60 p-4 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-brand-coffee">
                      {rev.profile?.full_name || "Pelanggan"}
                    </p>
                    <p className="text-[11px] font-semibold text-brand-caramelDark">
                      {rev.product?.name || "Menu SILKY & SIP"}
                    </p>
                  </div>
                  <span className="text-[11px] text-brand-coffeeMuted">
                    {formatDateShort(rev.created_at)}
                  </span>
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
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
