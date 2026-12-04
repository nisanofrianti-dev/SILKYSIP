"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CheckCircle2, XCircle, ZoomIn, X, Loader2 } from "lucide-react";
import type { Payment } from "@/types/database";
import { formatDateTime, formatRupiah, getPaymentStatusColor } from "@/lib/utils";
import { useToast } from "@/components/ToastProvider";

export function AdminPaymentsClient({
  initialPayments,
}: {
  initialPayments: Payment[];
}) {
  const router = useRouter();
  const toast = useToast();

  const [payments, setPayments] = useState<Payment[]>(initialPayments);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [zoomUrl, setZoomUrl] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<Payment | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = payments.filter(
    (p) => statusFilter === "all" || p.payment_status === statusFilter
  );

  async function openProof(path: string) {
    if (!path) {
      toast.info("Pembeli belum mengunggah bukti pembayaran");
      return;
    }
    const res = await fetch(
      `/api/payment-proof/signed-url?path=${encodeURIComponent(path)}`,
      { credentials: "include" }
    );
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.url) {
      toast.error(
        "Gagal memuat bukti pembayaran",
        data?.error || `HTTP ${res.status}`
      );
      if (res.status === 401) {
        router.push("/admin/login?next=/admin/payments");
      }
      return;
    }
    setZoomUrl(data.url);
  }

  async function verifyPayment(
    payment: Payment,
    action: "approve" | "reject",
    reason = ""
  ) {
    setBusyId(payment.id);
    try {
      const res = await fetch("/api/admin/payments/verify", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: payment.order_id,
          action,
          rejectionReason: reason,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(
          "Gagal memverifikasi pembayaran",
          data?.error || `HTTP ${res.status}`
        );
        if (res.status === 401) {
          router.push("/admin/login?next=/admin/payments");
        }
        return;
      }

      const nextStatus = action === "approve" ? "Berhasil" : "Ditolak";
      setPayments((prev) =>
        prev.map((p) =>
          p.id === payment.id
            ? {
                ...p,
                payment_status: nextStatus,
                rejection_reason: reason,
                verified_at: new Date().toISOString(),
              }
            : p
        )
      );

      setRejectTarget(null);
      setRejectReason("");
      toast.success(
        action === "approve"
          ? "Pembayaran Diverifikasi & Stok Diperbarui"
          : "Pembayaran Ditolak"
      );
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-brand-caramel">
            Verifikasi QRIS
          </span>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-brand-coffee">
            Kelola Pembayaran
          </h1>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-2xl border border-brand-latte bg-white px-4 py-2 text-xs font-semibold text-brand-coffee"
        >
          <option value="all">Semua Status ({payments.length})</option>
          <option value="Menunggu Verifikasi">Menunggu Verifikasi</option>
          <option value="Menunggu Pembayaran">Menunggu Pembayaran</option>
          <option value="Berhasil">Berhasil</option>
          <option value="Ditolak">Ditolak</option>
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filtered.length === 0 ? (
          <div className="md:col-span-2 bg-white rounded-3xl p-10 border border-brand-latte/70 text-center text-xs text-brand-coffeeMuted">
            Tidak ada data pembayaran untuk filter ini.
          </div>
        ) : (
          filtered.map((p) => (
            <div
              key={p.id}
              className="bg-white rounded-3xl p-5 border border-brand-latte/70 shadow-soft space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-serif text-lg font-bold text-brand-coffee">
                    {p.order?.order_number || p.order_id}
                  </p>
                  <p className="text-xs text-brand-coffeeMuted">
                    {p.order?.recipient_name} • {formatDateTime(p.created_at)}
                  </p>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-[11px] font-bold border ${getPaymentStatusColor(
                    p.payment_status
                  )}`}
                >
                  {p.order?.order_status === "Dibatalkan"
                    ? "Dibatalkan"
                    : p.payment_status}
                </span>
              </div>

              <div className="rounded-2xl bg-brand-ivory/80 px-4 py-3 flex items-center justify-between text-xs">
                <span className="text-brand-coffeeMuted font-medium">
                  Nominal ({p.payment_method})
                </span>
                <span className="text-base font-bold text-brand-caramelDark">
                  {formatRupiah(p.amount)}
                </span>
              </div>

              {p.rejection_reason && (
                <p className="text-xs text-rose-700 bg-rose-50 rounded-xl px-3 py-2">
                  Alasan Penolakan: {p.rejection_reason}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  disabled={!p.proof_image_url}
                  onClick={() => openProof(p.proof_image_url)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-brand-ivory border border-brand-latte text-xs font-bold text-brand-coffee hover:border-brand-caramel disabled:opacity-40 cursor-pointer"
                >
                  <ZoomIn className="w-3.5 h-3.5 text-brand-caramel" />
                  <span>
                    {p.proof_image_url ? "Lihat & Perbesar Bukti" : "Belum Ada Bukti"}
                  </span>
                </button>

                {p.payment_status !== "Berhasil" &&
                  p.order?.order_status !== "Dibatalkan" && (
                  <>
                    <button
                      type="button"
                      disabled={busyId === p.id}
                      onClick={() => verifyPayment(p, "approve")}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-800 disabled:opacity-50 cursor-pointer"
                    >
                      {busyId === p.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      )}
                      <span>Verifikasi</span>
                    </button>

                    <button
                      type="button"
                      disabled={busyId === p.id}
                      onClick={() => {
                        setRejectTarget(p);
                        setRejectReason("");
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold hover:bg-rose-100 disabled:opacity-50 cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Tolak</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Proof Zoom Lightbox Modal */}
      {zoomUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setZoomUrl(null)}
        >
          <div
            className="relative max-w-3xl w-full bg-white rounded-3xl p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setZoomUrl(null)}
              className="absolute top-3 right-3 p-2 rounded-full bg-brand-coffee text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <img
              src={zoomUrl}
              alt="Bukti pembayaran diperbesar"
              className="w-full max-h-[80vh] object-contain rounded-2xl"
            />
          </div>
        </div>
      )}

      {/* Reject Reason Modal */}
      {rejectTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4">
            <h3 className="font-serif text-lg font-bold text-brand-coffee">
              Tolak Pembayaran {rejectTarget.order?.order_number}
            </h3>
            <textarea
              rows={3}
              required
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Tuliskan alasan penolakan (contoh: Nominal transfer tidak sesuai atau gambar buram)..."
              className="w-full rounded-2xl border border-brand-latte bg-brand-cream/50 p-3 text-xs focus:outline-none focus:border-brand-caramel"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="px-4 py-2 rounded-full border border-brand-latte text-xs font-bold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={busyId === rejectTarget.id}
                onClick={() => verifyPayment(rejectTarget, "reject", rejectReason)}
                className="px-5 py-2 rounded-full bg-rose-700 text-white text-xs font-bold cursor-pointer"
              >
                Konfirmasi Tolak
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
