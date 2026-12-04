"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Loader2, Check } from "lucide-react";
import { useToast } from "./ToastProvider";
import { cn } from "@/lib/utils";
import type { CartCustomization } from "@/types/database";

interface AddToCartButtonProps {
  productId: string;
  productName: string;
  stock: number;
  isActive?: boolean;
  quantity?: number;
  customization?: CartCustomization | null;
  label?: string;
  className?: string;
}

export function AddToCartButton({
  productId,
  productName,
  stock,
  isActive = true,
  quantity = 1,
  customization = null,
  label = "Add to Cart",
  className,
}: AddToCartButtonProps) {
  const router = useRouter();
  const toast = useToast();
  const [loading, setLoading] = useState(false);
  const [added, setAdded] = useState(false);

  const disabled = !isActive || stock <= 0 || loading;

  async function handleAdd() {
    if (disabled) return;
    setLoading(true);
    try {
      const res = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, quantity, customization }),
      });

      if (res.status === 401) {
        toast.info(
          "Login Diperlukan",
          "Masuk ke akun Anda untuk menyimpan produk ke keranjang."
        );
        router.push(`/login?next=${encodeURIComponent(window.location.pathname)}`);
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        toast.error("Gagal menambahkan", data.error || "Terjadi kesalahan");
        return;
      }

      setAdded(true);
      toast.success("Ditambahkan ke Keranjang", `${quantity}x ${productName}`);
      router.refresh();
      setTimeout(() => setAdded(false), 1600);
    } catch {
      toast.error("Koneksi Gagal", "Tidak dapat menambahkan produk saat ini.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={handleAdd}
      className={cn(
        "inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full font-semibold text-xs transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed",
        added
          ? "bg-emerald-700 text-white"
          : "bg-brand-coffee text-white hover:bg-brand-coffeeLight active:scale-[0.98]",
        className
      )}
    >
      {loading ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin" />
      ) : added ? (
        <Check className="w-3.5 h-3.5" />
      ) : (
        <Plus className="w-3.5 h-3.5" />
      )}
      <span>{stock <= 0 ? "Habis" : added ? "Ditambahkan" : label}</span>
    </button>
  );
}
