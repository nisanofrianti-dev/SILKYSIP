"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { KeyRound, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useToast } from "@/components/ToastProvider";

export default function ResetPasswordPage() {
  const router = useRouter();
  const toast = useToast();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 6) {
      toast.error("Password minimal 6 karakter");
      return;
    }
    if (password !== confirm) {
      toast.error("Konfirmasi password tidak cocok");
      return;
    }

    const supabase = createClient();
    if (!supabase) {
      toast.error("Supabase belum dikonfigurasi");
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        toast.error("Gagal memperbarui password", error.message);
        return;
      }
      toast.success("Password berhasil diperbarui!");
      router.push("/dashboard");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-pattern flex flex-col justify-center py-12 px-4">
      <div className="max-w-md w-full mx-auto bg-white rounded-3xl p-8 border border-brand-latte shadow-warm space-y-5">
        <div className="space-y-1">
          <h1 className="font-serif text-2xl font-bold text-brand-coffee">
            Atur Ulang Password
          </h1>
          <p className="text-xs text-brand-coffeeMuted">
            Masukkan password baru untuk akun SILKY &amp; SIP Anda.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-brand-coffee mb-1.5">
              Password Baru
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimal 6 karakter"
              className="w-full rounded-2xl border border-brand-latte bg-brand-cream/50 px-4 py-3 text-sm focus:outline-none focus:border-brand-caramel"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-brand-coffee mb-1.5">
              Konfirmasi Password Baru
            </label>
            <input
              type="password"
              required
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="Ulangi password baru"
              className="w-full rounded-2xl border border-brand-latte bg-brand-cream/50 px-4 py-3 text-sm focus:outline-none focus:border-brand-caramel"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-brand-coffee text-white py-3.5 text-sm font-bold hover:bg-brand-coffeeLight transition-all cursor-pointer disabled:opacity-60"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
            <span>{loading ? "Menyimpan..." : "Simpan Password Baru"}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
