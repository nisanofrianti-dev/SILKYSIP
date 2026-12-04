"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, ShieldCheck, ArrowRight } from "lucide-react";
import type { CartItem, Profile, StoreSettings } from "@/types/database";
import { formatRupiah } from "@/lib/utils";
import { useToast } from "./ToastProvider";

interface CheckoutClientProps {
  profile: Profile;
  items: CartItem[];
  settings: StoreSettings;
}

export function CheckoutClient({ profile, items, settings }: CheckoutClientProps) {
  const router = useRouter();
  const toast = useToast();

  const [recipientName, setRecipientName] = useState(profile.full_name || "");
  const [phone, setPhone] = useState(profile.phone || "");
  const [province, setProvince] = useState("");
  const [city, setCity] = useState("");
  const [district, setDistrict] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [address, setAddress] = useState(profile.address || "");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const subtotal = items.reduce(
    (sum, item) => sum + (item.product?.price ?? 0) * item.quantity,
    0
  );
  const shippingCost = subtotal >= 35000 ? 0 : settings.shipping_cost;
  const total = subtotal + shippingCost;

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipientName,
          phone,
          province,
          city,
          district,
          postalCode,
          address,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error("Checkout Gagal", data.error || "Periksa kembali data Anda");
        return;
      }

      toast.success(
        "Pesanan Berhasil Dibuat!",
        `Nomor Pesanan: ${data.order.order_number}`
      );
      router.push(`/payment/${data.order.order_id}`);
      router.refresh();
    } catch {
      toast.error("Kesalahan jaringan saat checkout");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleCheckout} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-8 border border-brand-latte/70 shadow-soft space-y-5">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-brand-caramel">
            Pemesanan &amp; Pengiriman
          </span>
          <h1 className="font-serif text-2xl font-bold text-brand-coffee">
            Lengkapi Alamat Pengiriman
          </h1>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-brand-coffee mb-1.5">
              Nama Penerima *
            </label>
            <input
              type="text"
              required
              value={recipientName}
              onChange={(e) => setRecipientName(e.target.value)}
              placeholder="Nama lengkap penerima"
              className="w-full rounded-2xl border border-brand-latte bg-brand-cream/50 px-4 py-2.5 text-sm focus:outline-none focus:border-brand-caramel"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-brand-coffee mb-1.5">
              Nomor WhatsApp *
            </label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="08xxxxxxxxxx"
              className="w-full rounded-2xl border border-brand-latte bg-brand-cream/50 px-4 py-2.5 text-sm focus:outline-none focus:border-brand-caramel"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-brand-coffee mb-1.5">
              Provinsi *
            </label>
            <input
              type="text"
              required
              value={province}
              onChange={(e) => setProvince(e.target.value)}
              placeholder="Contoh: Sumatera Selatan"
              className="w-full rounded-2xl border border-brand-latte bg-brand-cream/50 px-4 py-2.5 text-sm focus:outline-none focus:border-brand-caramel"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-brand-coffee mb-1.5">
              Kota / Kabupaten *
            </label>
            <input
              type="text"
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Contoh: Kota Palembang"
              className="w-full rounded-2xl border border-brand-latte bg-brand-cream/50 px-4 py-2.5 text-sm focus:outline-none focus:border-brand-caramel"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-brand-coffee mb-1.5">
              Kecamatan *
            </label>
            <input
              type="text"
              required
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              placeholder="Contoh: Ilir Barat I"
              className="w-full rounded-2xl border border-brand-latte bg-brand-cream/50 px-4 py-2.5 text-sm focus:outline-none focus:border-brand-caramel"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-brand-coffee mb-1.5">
              Kode Pos *
            </label>
            <input
              type="text"
              required
              value={postalCode}
              onChange={(e) => setPostalCode(e.target.value)}
              placeholder="Contoh: 30139"
              className="w-full rounded-2xl border border-brand-latte bg-brand-cream/50 px-4 py-2.5 text-sm focus:outline-none focus:border-brand-caramel"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-brand-coffee mb-1.5">
            Alamat Lengkap *
          </label>
          <textarea
            required
            rows={3}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Nama jalan, nomor rumah, RT/RW, patokan..."
            className="w-full rounded-2xl border border-brand-latte bg-brand-cream/50 px-4 py-2.5 text-sm focus:outline-none focus:border-brand-caramel"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-brand-coffee mb-1.5">
            Catatan Pengiriman (Opsional)
          </label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Contoh: Kirim siang hari / titip di pos satpam"
            className="w-full rounded-2xl border border-brand-latte bg-brand-cream/50 px-4 py-2.5 text-sm focus:outline-none focus:border-brand-caramel"
          />
        </div>
      </div>

      {/* Order Summary */}
      <div className="lg:col-span-5 bg-white rounded-3xl p-6 border border-brand-latte/70 shadow-warm space-y-5 sticky top-24">
        <h2 className="font-serif text-xl font-bold text-brand-coffee">
          Daftar Produk ({items.reduce((s, i) => s + i.quantity, 0)})
        </h2>

        <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-3 rounded-2xl bg-brand-cream/60 p-3 border border-brand-latte/50"
            >
              <div className="min-w-0">
                <p className="text-xs font-bold text-brand-coffee truncate">
                  {item.product?.name}
                </p>
                <p className="text-[11px] text-brand-coffeeMuted">
                  {item.quantity} x {formatRupiah(item.product?.price ?? 0)}
                </p>
              </div>
              <span className="text-xs font-bold text-brand-coffee shrink-0">
                {formatRupiah((item.product?.price ?? 0) * item.quantity)}
              </span>
            </div>
          ))}
        </div>

        <div className="space-y-2.5 pt-3 border-t border-brand-latte text-sm">
          <div className="flex justify-between text-brand-coffeeMuted">
            <span>Subtotal</span>
            <span className="font-semibold text-brand-coffee">{formatRupiah(subtotal)}</span>
          </div>
          <div className="flex justify-between text-brand-coffeeMuted">
            <span>Ongkos Kirim</span>
            <span className="font-semibold text-brand-coffee">
              {shippingCost === 0 ? "Gratis (Min. Rp 35.000)" : formatRupiah(shippingCost)}
            </span>
          </div>
          <div className="flex justify-between text-base font-bold text-brand-coffee pt-2 border-t border-brand-latte/60">
            <span>Total Pembayaran</span>
            <span className="text-brand-caramelDark">{formatRupiah(total)}</span>
          </div>
        </div>

        <div className="rounded-2xl bg-brand-ivory p-3.5 text-[11px] text-brand-coffeeMuted flex items-start gap-2.5">
          <ShieldCheck className="w-4 h-4 text-brand-caramel shrink-0 mt-0.5" />
          <span>
            Setelah pesanan dibuat, Anda akan diarahkan ke halaman pembayaran QRIS resmi SILKY &amp; SIP.
          </span>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-brand-coffee text-white py-3.5 text-sm font-bold hover:bg-brand-coffeeLight transition-all cursor-pointer disabled:opacity-60"
        >
          {submitting ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <ArrowRight className="w-4 h-4" />
          )}
          <span>{submitting ? "Membuat Pesanan..." : "Buat Pesanan & Bayar QRIS"}</span>
        </button>
      </div>
    </form>
  );
}
