"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Upload,
  Loader2,
  QrCode,
  CheckCircle2,
  AlertCircle,
  Truck,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import type { Order, Payment, StoreSettings } from "@/types/database";
import { formatDateTime, formatRupiah, getPaymentStatusColor } from "@/lib/utils";
import { useToast } from "./ToastProvider";
import { WhatsAppButton } from "./WhatsAppButton";

interface PaymentProofClientProps {
  userId: string;
  order: Order;
  payment: Payment;
  settings: StoreSettings;
  instructions: string[];
}

export function PaymentProofClient({
  userId,
  order,
  payment,
  settings,
  instructions,
}: PaymentProofClientProps) {
  const router = useRouter();
  const toast = useToast();

  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [proofUrl, setProofUrl] = useState<string | null>(null);

  const isCancelled = order.order_status === "Dibatalkan";
  const canCancel =
    !isCancelled &&
    order.payment_status !== "Berhasil" &&
    ["Pesanan Dibuat", "Menunggu Pembayaran", "Verifikasi Pembayaran"].includes(
      order.order_status
    );

  const qrisImage = settings.qris_image_url || payment.qr_image_url;

  useEffect(() => {
    if (!payment.proof_image_url) return;
    let cancelled = false;
    async function fetchProof() {
      const res = await fetch(
        `/api/payment-proof/signed-url?path=${encodeURIComponent(payment.proof_image_url)}`
      );
      if (res.ok) {
        const data = await res.json();
        if (!cancelled && data.url) setProofUrl(data.url);
      }
    }
    fetchProof();
    return () => {
      cancelled = true;
    };
  }, [payment.proof_image_url]);

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!file) {
      toast.error("Pilih file bukti pembayaran terlebih dahulu");
      return;
    }

    const supabase = createClient();
    if (!supabase) {
      toast.error("Supabase belum dikonfigurasi");
      return;
    }

    setUploading(true);
    try {
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const filePath = `${userId}/${order.id}-${Date.now()}.${ext}`;

      const { error: uploadErr } = await supabase.storage
        .from("payment-proofs")
        .upload(filePath, file, { upsert: true });

      if (uploadErr) {
        toast.error("Gagal mengunggah bukti", uploadErr.message);
        return;
      }

      const { error: updatePayErr } = await supabase
        .from("payments")
        .update({
          proof_image_url: filePath,
          payment_status: "Menunggu Verifikasi",
          rejection_reason: "",
        })
        .eq("id", payment.id);

      if (updatePayErr) {
        toast.error("Gagal menyimpan status pembayaran", updatePayErr.message);
        return;
      }

      await supabase
        .from("orders")
        .update({
          payment_status: "Menunggu Verifikasi",
          order_status: "Verifikasi Pembayaran",
        })
        .eq("id", order.id);

      toast.success(
        "Bukti Pembayaran Terkirim",
        "Admin akan segera memverifikasi pembayaran Anda."
      );
      setFile(null);
      router.refresh();
    } finally {
      setUploading(false);
    }
  }

  async function handleCancelOrder() {
    if (!canCancel || cancelling) return;
    setCancelling(true);
    try {
      const res = await fetch(`/api/orders/${order.id}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(
          "Gagal membatalkan pesanan",
          data?.error || "Terjadi kesalahan"
        );
        return;
      }
      toast.success("Pesanan berhasil dibatalkan");
      router.push("/orders");
      router.refresh();
    } finally {
      setCancelling(false);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: QRIS Display & Instructions */}
      <div className="lg:col-span-6 bg-white rounded-3xl p-6 sm:p-8 border border-brand-latte/70 shadow-soft space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-brand-caramel">
              Pembayaran QRIS Resmi Toko
            </span>
            <h1 className="font-serif text-2xl font-bold text-brand-coffee">
              {order.order_number}
            </h1>
            <p className="text-xs text-brand-coffeeMuted mt-0.5">
              Dibuat pada {formatDateTime(order.created_at)}
            </p>
          </div>
          <span
            className={`px-3 py-1 rounded-full text-xs font-bold border ${getPaymentStatusColor(
              payment.payment_status
            )}`}
          >
            {payment.payment_status}
          </span>
        </div>

        <div className="rounded-2xl bg-brand-ivory/80 border border-brand-latte p-5 text-center space-y-2">
          <p className="text-xs font-semibold text-brand-coffeeMuted">
            Total yang Harus Dibayar
          </p>
          <p className="font-serif text-3xl font-bold text-brand-caramelDark">
            {formatRupiah(payment.amount)}
          </p>
        </div>

        {/* QRIS Image */}
        <div className="rounded-3xl border-2 border-dashed border-brand-latte bg-brand-cream/50 p-6 flex flex-col items-center justify-center text-center space-y-3">
          {qrisImage ? (
            <img
              src={qrisImage}
              alt="QRIS SILKY & SIP"
              className="max-w-[260px] w-full rounded-2xl border border-brand-latte bg-white p-2 shadow-sm"
            />
          ) : (
            <div className="py-8 space-y-2">
              <QrCode className="w-14 h-14 mx-auto text-brand-caramel" />
              <p className="text-sm font-bold text-brand-coffee">
                QRIS Toko Belum Diunggah Admin
              </p>
              <p className="text-xs text-brand-coffeeMuted max-w-xs mx-auto">
                Admin dapat mengunggah gambar QRIS resmi SILKY &amp; SIP di menu Pengaturan Admin, atau hubungi admin via WhatsApp di bawah.
              </p>
            </div>
          )}
        </div>

        <div className="space-y-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-brand-coffee">
            Instruksi Pembayaran
          </h2>
          <ol className="space-y-1.5 text-xs text-brand-coffeeMuted list-decimal list-inside leading-relaxed">
            {instructions.map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ol>
        </div>
      </div>

      {/* Right: Upload Proof & Status */}
      <div className="lg:col-span-6 space-y-6">
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-brand-latte/70 shadow-soft space-y-5">
          <h2 className="font-serif text-xl font-bold text-brand-coffee">
            Konfirmasi &amp; Bukti Pembayaran
          </h2>

          {isCancelled && (
            <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 flex items-start gap-3 text-xs text-rose-900">
              <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
              <div>
                <p className="font-bold">Pesanan Telah Dibatalkan</p>
                <p className="mt-0.5">
                  Pesanan ini sudah dibatalkan sehingga tidak perlu melakukan pembayaran.
                </p>
              </div>
            </div>
          )}

          {!isCancelled && payment.payment_status === "Berhasil" && (
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex items-start gap-3 text-xs text-emerald-900">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <div className="space-y-1">
                <p className="font-bold">Pembayaran Terverifikasi!</p>
                <p>
                  Pesanan Anda telah dikonfirmasi admin dan sedang diproses.
                </p>
                <Link
                  href={`/shipping/${order.id}`}
                  className="inline-flex items-center gap-1.5 font-bold text-emerald-800 underline pt-1"
                >
                  <Truck className="w-3.5 h-3.5" />
                  <span>Lacak Status Pengiriman →</span>
                </Link>
              </div>
            </div>
          )}

          {!isCancelled && payment.payment_status === "Ditolak" && (
            <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 flex items-start gap-3 text-xs text-rose-900">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
              <div>
                <p className="font-bold">Pembayaran Ditolak</p>
                <p className="mt-0.5">
                  Alasan: {payment.rejection_reason || "Bukti transfer tidak sesuai."}
                </p>
                <p className="mt-1 font-medium">
                  Silakan unggah ulang bukti transfer yang valid di bawah ini.
                </p>
              </div>
            </div>
          )}

          {proofUrl && (
            <div className="space-y-2">
              <p className="text-xs font-bold text-brand-coffee">
                Bukti Pembayaran Terunggah:
              </p>
              <img
                src={proofUrl}
                alt="Bukti pembayaran"
                className="max-h-72 rounded-2xl border border-brand-latte object-contain bg-brand-cream p-2"
              />
            </div>
          )}

          {!isCancelled && payment.payment_status !== "Berhasil" && (
            <form onSubmit={handleUpload} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-brand-coffee mb-2">
                  Unggah Foto / Screenshot Bukti Transfer QRIS
                </label>
                <input
                  type="file"
                  accept="image/*"
                  required
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                  className="w-full rounded-2xl border border-brand-latte bg-brand-cream/50 px-4 py-3 text-xs text-brand-coffee file:mr-4 file:rounded-full file:border-0 file:bg-brand-coffee file:px-4 file:py-1.5 file:text-xs file:font-bold file:text-white"
                />
              </div>

              <button
                type="submit"
                disabled={uploading}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-brand-caramel text-white py-3.5 text-sm font-bold hover:bg-brand-caramelDark transition-all cursor-pointer disabled:opacity-60"
              >
                {uploading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Upload className="w-4 h-4" />
                )}
                <span>
                  {uploading
                    ? "Mengunggah Bukti..."
                    : payment.proof_image_url
                    ? "Unggah Ulang Bukti Pembayaran"
                    : "Kirim Bukti Pembayaran"}
                </span>
              </button>
            </form>
          )}

          <div className="pt-4 border-t border-brand-latte/50 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-brand-coffeeMuted">
              Butuh bantuan verifikasi?
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {canCancel && (
                <button
                  type="button"
                  disabled={cancelling}
                  onClick={handleCancelOrder}
                  className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 border border-rose-200 px-4 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer disabled:opacity-60"
                >
                  {cancelling ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <XCircle className="w-3.5 h-3.5" />
                  )}
                  <span>{cancelling ? "Membatalkan..." : "Batalkan Pesanan"}</span>
                </button>
              )}
              <WhatsAppButton
                whatsappNumber={settings.whatsapp_number}
                message={`Halo Admin ${settings.store_name}, saya sudah melakukan pembayaran QRIS untuk nomor pesanan ${order.order_number} sebesar ${formatRupiah(payment.amount)}. Mohon dibantu verifikasi.`}
                label="Konfirmasi via WhatsApp Admin"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
