"use client";

import Link from "next/link";
import { useState } from "react";
import { Mail, Loader2, ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useToast } from "@/components/ToastProvider";

export default function ForgotPasswordPage() {
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const supabase = createClient();
    if (!supabase) {
      toast.error("Supabase belum dikonfigurasi");
      return;
    }

    setLoading(true);
    try {
      const origin = window.location.origin;
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${origin}/auth/callback?next=/reset-password`,
      });
      if (error) {
        toast.error("Gagal mengirim email", error.message);
        return;
      }
      setSent(true);
      toast.success("Tautan reset terkirim", "Periksa kotak masuk atau spam email Anda.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-pattern flex flex-col justify-center py-12 px-4">
      <div className="max-w-md w-full mx-auto space-y-6">
        <Link
          href="/login"
          className="inline-flex items-center gap-2 text-xs font-bold text-brand-coffeeMuted hover:text-brand-coffee"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Login</span>
        </Link>

        <div className="bg-white rounded-3xl p-8 border border-brand-latte shadow-warm space-y-5">
          <div className="space-y-1">
            <h1 className="font-serif text-2xl font-bold text-brand-coffee">
              Lupa Password
            </h1>
            <p className="text-xs text-brand-coffeeMuted">
              Masukkan email terdaftar untuk menerima tautan pengaturan ulang password.
            </p>
          </div>

          {sent ? (
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 text-xs text-emerald-900 leading-relaxed">
              Tautan reset password telah dikirim ke <strong>{email}</strong>. Klik tautan pada email tersebut untuk membuat password baru.
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-brand-coffee mb-1.5">
                  Email Terdaftar
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="w-full rounded-2xl border border-brand-latte bg-brand-cream/50 px-4 py-3 text-sm focus:outline-none focus:border-brand-caramel"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-brand-coffee text-white py-3.5 text-sm font-bold hover:bg-brand-coffeeLight transition-all cursor-pointer disabled:opacity-60"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4" />}
                <span>{loading ? "Mengirim..." : "Kirim Tautan Reset"}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
