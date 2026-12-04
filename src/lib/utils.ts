import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { OrderStatus, PaymentStatus, ShippingStatus } from "@/types/database";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })
    .format(amount)
    .replace(/\s+/g, " ");
}

export function formatDateTime(dateStr: string | null | undefined): string {
  if (!dateStr) return "-";
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatDateShort(dateStr: string | null | undefined): string {
  if (!dateStr) return "-";
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function normalizeWhatsAppNumber(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("0")) {
    return `62${digits.slice(1)}`;
  }
  return digits;
}

export function buildWhatsAppUrl(rawNumber: string, message: string): string | null {
  const normalized = normalizeWhatsAppNumber(rawNumber);
  if (!normalized) return null;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

export function sanitizeText(input: string, maxLen = 1000): string {
  return input
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .trim()
    .slice(0, maxLen);
}

export const ORDER_STATUS_FLOW: OrderStatus[] = [
  "Pesanan Dibuat",
  "Menunggu Pembayaran",
  "Verifikasi Pembayaran",
  "Diproses",
  "Siap Dikirim",
  "Dalam Pengiriman",
  "Selesai",
];

export const SHIPPING_STATUS_FLOW: ShippingStatus[] = [
  "Menunggu diproses",
  "Pesanan diproses",
  "Siap dikirim",
  "Dalam pengiriman",
  "Pesanan diterima",
];

export function getPaymentStatusColor(status: PaymentStatus): string {
  switch (status) {
    case "Berhasil":
      return "bg-emerald-100 text-emerald-800 border-emerald-200";
    case "Menunggu Verifikasi":
      return "bg-amber-100 text-amber-800 border-amber-200";
    case "Ditolak":
      return "bg-rose-100 text-rose-800 border-rose-200";
    case "Menunggu Pembayaran":
    default:
      return "bg-brand-ivory text-brand-coffeeMuted border-brand-latte";
  }
}

export function getOrderStatusColor(status: OrderStatus): string {
  switch (status) {
    case "Selesai":
      return "bg-emerald-100 text-emerald-800 border-emerald-200";
    case "Dalam Pengiriman":
    case "Siap Dikirim":
    case "Diproses":
      return "bg-amber-100 text-amber-900 border-amber-200";
    case "Verifikasi Pembayaran":
      return "bg-orange-100 text-orange-800 border-orange-200";
    case "Dibatalkan":
      return "bg-rose-100 text-rose-800 border-rose-200";
    default:
      return "bg-brand-ivory text-brand-coffeeMuted border-brand-latte";
  }
}

export function getShippingStatusColor(status: ShippingStatus): string {
  switch (status) {
    case "Pesanan diterima":
      return "bg-emerald-100 text-emerald-800 border-emerald-200";
    case "Dalam pengiriman":
      return "bg-amber-100 text-amber-900 border-amber-200";
    case "Siap dikirim":
    case "Pesanan diproses":
      return "bg-orange-100 text-orange-800 border-orange-200";
    default:
      return "bg-brand-ivory text-brand-coffeeMuted border-brand-latte";
  }
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}
