"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Save, Loader2, QrCode, Store } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { StoreSettings } from "@/types/database";
import { useToast } from "@/components/ToastProvider";

export function AdminSettingsClient({
  initialSettings,
}: {
  initialSettings: StoreSettings;
}) {
  const router = useRouter();
  const toast = useToast();

  const [storeName, setStoreName] = useState(initialSettings.store_name);
  const [whatsappNumber, setWhatsappNumber] = useState(
    initialSettings.whatsapp_number
  );
  const [shippingCost, setShippingCost] = useState(
    String(initialSettings.shipping_cost)
  );
  const [minimumStockDefault, setMinimumStockDefault] = useState(
    String(initialSettings.minimum_stock_default)
  );
  const [promoText, setPromoText] = useState(initialSettings.promo_text);
  const [storeInfo, setStoreInfo] = useState(initialSettings.store_info);
  const [logoUrl, setLogoUrl] = useState(initialSettings.logo_url);
  const [qrisUrl, setQrisUrl] = useState(initialSettings.qris_image_url);

  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [qrisFile, setQrisFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  async function uploadAsset(
    supabase: NonNullable<ReturnType<typeof createClient>>,
    file: File,
    prefix: string
  ) {
    const ext = file.name.split(".").pop()?.toLowerCase() || "png";
    const path = `${prefix}-${Date.now()}.${ext}`;
    const { error } = await supabase.storage
      .from("store-assets")
      .upload(path, file, { upsert: true });

    if (error) {
      throw new Error(error.message);
    }
    const { data } = supabase.storage.from("store-assets").getPublicUrl(path);
    return data.publicUrl;
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const supabase = createClient();
    if (!supabase) {
      toast.error("Supabase belum dikonfigurasi");
      return;
    }

    setSaving(true);
    try {
      let nextLogoUrl = logoUrl;
      let nextQrisUrl = qrisUrl;

      if (logoFile) {
        nextLogoUrl = await uploadAsset(supabase, logoFile, "logo");
        setLogoUrl(nextLogoUrl);
      }
      if (qrisFile) {
        nextQrisUrl = await uploadAsset(supabase, qrisFile, "qris");
        setQrisUrl(nextQrisUrl);
      }

      const payload = {
        store_name: storeName.trim(),
        whatsapp_number: whatsappNumber.trim(),
        shipping_cost: Math.max(0, Number(shippingCost) || 0),
        minimum_stock_default: Math.max(0, Number(minimumStockDefault) || 0),
        promo_text: promoText.trim(),
        store_info: storeInfo.trim(),
        logo_url: nextLogoUrl,
        qris_image_url: nextQrisUrl,
        updated_at: new Date().toISOString(),
      };

      if (initialSettings.id && initialSettings.id !== "default") {
        const { error } = await supabase
          .from("store_settings")
          .update(payload)
          .eq("id", initialSettings.id);
        if (error) throw new Error(error.message);
      } else {
        const { error } = await supabase.from("store_settings").insert(payload);
        if (error) throw new Error(error.message);
      }

      setLogoFile(null);
      setQrisFile(null);
      toast.success("Pengaturan toko berhasil disimpan");
      router.refresh();
    } catch (err) {
      toast.error(
        "Gagal menyimpan pengaturan",
        err instanceof Error ? err.message : "Terjadi kesalahan"
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <span className="text-[11px] font-bold uppercase tracking-wider text-brand-caramel">
          Konfigurasi Toko
        </span>
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-brand-coffee">
          Pengaturan Toko &amp; Pembayaran
        </h1>
      </div>

      <form
        onSubmit={handleSave}
        className="bg-white rounded-3xl p-6 sm:p-8 border border-brand-latte/70 shadow-soft space-y-6"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-bold text-brand-coffee mb-1.5">
              Nama Toko *
            </label>
            <input
              type="text"
              required
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              className="w-full rounded-2xl border border-brand-latte bg-brand-cream/50 px-4 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-brand-coffee mb-1.5">
              Nomor WhatsApp Admin (Format: 62812xxxxxxx)
            </label>
            <input
              type="text"
              value={whatsappNumber}
              onChange={(e) => setWhatsappNumber(e.target.value)}
              placeholder="628xxxxxxxxxx"
              className="w-full rounded-2xl border border-brand-latte bg-brand-cream/50 px-4 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-brand-coffee mb-1.5">
              Ongkos Kirim Default (Rp)
            </label>
            <input
              type="number"
              min={0}
              value={shippingCost}
              onChange={(e) => setShippingCost(e.target.value)}
              className="w-full rounded-2xl border border-brand-latte bg-brand-cream/50 px-4 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-brand-coffee mb-1.5">
              Batas Minimum Stok Default
            </label>
            <input
              type="number"
              min={0}
              value={minimumStockDefault}
              onChange={(e) => setMinimumStockDefault(e.target.value)}
              className="w-full rounded-2xl border border-brand-latte bg-brand-cream/50 px-4 py-2.5 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-brand-coffee mb-1.5">
            Teks Banner Promo
          </label>
          <input
            type="text"
            value={promoText}
            onChange={(e) => setPromoText(e.target.value)}
            className="w-full rounded-2xl border border-brand-latte bg-brand-cream/50 px-4 py-2.5 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-brand-coffee mb-1.5">
            Informasi Toko (Ditampilkan di Footer)
          </label>
          <textarea
            rows={3}
            value={storeInfo}
            onChange={(e) => setStoreInfo(e.target.value)}
            className="w-full rounded-2xl border border-brand-latte bg-brand-cream/50 px-4 py-2.5 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 border-t border-brand-latte/50">
          {/* Logo Upload */}
          <div className="space-y-3">
            <label className="text-xs font-bold text-brand-coffee flex items-center gap-2">
              <Store className="w-4 h-4 text-brand-caramel" />
              <span>Logo Toko (Bucket: store-assets)</span>
            </label>
            {logoUrl && (
              <img
                src={logoUrl}
                alt="Logo toko"
                className="w-20 h-20 rounded-2xl object-cover border border-brand-latte"
              />
            )}
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setLogoFile(e.target.files?.[0] ?? null)}
              className="w-full rounded-2xl border border-brand-latte bg-brand-cream/50 px-4 py-2 text-xs file:mr-3 file:rounded-full file:border-0 file:bg-brand-coffee file:px-4 file:py-1 file:text-xs file:font-bold file:text-white"
            />
          </div>

          {/* QRIS Upload */}
          <div className="space-y-3">
            <label className="text-xs font-bold text-brand-coffee flex items-center gap-2">
              <QrCode className="w-4 h-4 text-brand-caramel" />
              <span>Gambar QRIS Pembayaran Resmi Toko</span>
            </label>
            {qrisUrl && (
              <img
                src={qrisUrl}
                alt="QRIS toko"
                className="w-36 h-36 rounded-2xl object-contain border border-brand-latte bg-white p-1.5"
              />
            )}
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setQrisFile(e.target.files?.[0] ?? null)}
              className="w-full rounded-2xl border border-brand-latte bg-brand-cream/50 px-4 py-2 text-xs file:mr-3 file:rounded-full file:border-0 file:bg-brand-coffee file:px-4 file:py-1 file:text-xs file:font-bold file:text-white"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-full bg-brand-coffee text-white px-7 py-3 text-xs font-bold hover:bg-brand-coffeeLight cursor-pointer disabled:opacity-60"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          <span>Simpan Semua Pengaturan</span>
        </button>
      </form>
    </div>
  );
}
