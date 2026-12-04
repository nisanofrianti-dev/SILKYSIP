"use client";

import { MessageCircle } from "lucide-react";
import { buildWhatsAppUrl, cn } from "@/lib/utils";
import { useToast } from "@/components/ToastProvider";

interface WhatsAppButtonProps {
  whatsappNumber: string;
  message: string;
  label?: string;
  className?: string;
  variant?: "solid" | "outline" | "subtle";
}

export function WhatsAppButton({
  whatsappNumber,
  message,
  label = "Hubungi Admin via WhatsApp",
  className,
  variant = "solid",
}: WhatsAppButtonProps) {
  const toast = useToast();
  const url = buildWhatsAppUrl(whatsappNumber, message);

  if (!url) {
    return (
      <button
        type="button"
        onClick={() =>
          toast.info(
            "Nomor WhatsApp Toko Belum Diatur",
            "Admin dapat mengatur nomor WhatsApp resmi toko di menu Pengaturan Admin."
          )
        }
        className={cn(
          "inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold transition-all cursor-pointer",
          variant === "outline"
            ? "border border-brand-latte bg-white text-brand-coffeeMuted hover:border-brand-caramel"
            : "bg-brand-ivory text-brand-coffeeMuted border border-brand-latte hover:bg-brand-latte/50",
          className
        )}
      >
        <MessageCircle className="w-4 h-4 text-brand-caramel" />
        <span>{label}</span>
      </button>
    );
  }

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold transition-all",
        variant === "solid" &&
          "bg-emerald-700 text-white hover:bg-emerald-800 shadow-soft",
        variant === "outline" &&
          "bg-white border border-emerald-200 text-emerald-800 hover:bg-emerald-50",
        variant === "subtle" &&
          "bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200",
        className
      )}
    >
      <MessageCircle className="w-4 h-4" />
      <span>{label}</span>
    </a>
  );
}
