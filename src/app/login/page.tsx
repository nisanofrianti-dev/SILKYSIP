"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Coffee, Loader2, LogIn, ArrowLeft, ShieldCheck, Eye, EyeOff, AlertCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useToast } from "@/components/ToastProvider";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/dashboard";
  const authError = searchParams.get("error");
  const toast = useToast();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const supabase = createClient();
    if (!supabase) {
      toast.error(
        "Supabase Belum Dikonfigurasi",
        "Lengkapi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY pada .env.local"
      );
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error || !data.user) {
        toast.error("Gagal Masuk", error?.message || "Email atau password salah");
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", data.user.id)
        .single();

      if (profileError || !profile) {
        const isPermDenied = profileError?.code === "42501";
        toast.error(
          isPermDenied ? "Izin Tabel Supabase Belum Aktif" : "Profil Akun Tidak Ditemukan",
          isPermDenied
            ? "Jalankan query GRANT pada Section 7 di supabase/migrations/001_initial_schema.sql melalui Supabase SQL Editor."
            : "Pastikan trigger handle_new_user dan data di tabel profiles sudah tersedia."
        );
        return;
      }

      toast.success("Selamat datang kembali!");
      if (profile.role === "admin") {
        router.push("/admin");
      } else {
        router.push(nextPath);
      }
      router.refresh();
    } catch {
      toast.error("Terjadi kesalahan saat login");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-pattern flex flex-col justify-center py-12 px-4 sm:px-6">
      <div className="max-w-md w-full mx-auto space-y-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-bold text-brand-coffeeMuted hover:text-brand-coffee"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Beranda</span>
        </Link>

        <div className="bg-white rounded-3xl p-8 border border-brand-latte shadow-warm space-y-6">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-gradient-to-br from-brand-caramel to-brand-coffee flex items-center justify-center text-white shadow-warm">
              <Coffee className="w-6 h-6" />
            </div>
            <h1 className="font-serif text-2xl font-bold text-brand-coffee">
              Masuk ke SILKY &amp; SIP
            </h1>
            <p className="text-xs text-brand-coffeeMuted">
              Nikmati pengalaman belanja dessert &amp; coffee artisanal favorit Anda.
            </p>
          </div>

          {authError === "auth_callback_failed" && (
            <div className="rounded-2xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-800 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>Verifikasi tautan autentikasi gagal atau sudah kedaluwarsa. Silakan coba masuk kembali.</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-brand-coffee mb-1.5">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
                className="w-full rounded-2xl border border-brand-latte bg-brand-cream/50 px-4 py-3 text-sm text-brand-coffee focus:outline-none focus:border-brand-caramel"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-brand-coffee">Password</label>
                <Link
                  href="/forgot-password"
                  className="text-[11px] font-semibold text-brand-caramel hover:underline"
                >
                  Lupa password?
                </Link>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-2xl border border-brand-latte bg-brand-cream/50 pl-4 pr-11 py-3 text-sm text-brand-coffee focus:outline-none focus:border-brand-caramel"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Sembunyikan password" : "Lihat password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-brand-coffeeMuted hover:text-brand-coffee cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-brand-coffee text-white py-3.5 text-sm font-bold hover:bg-brand-coffeeLight transition-all cursor-pointer disabled:opacity-60"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogIn className="w-4 h-4" />}
              <span>{loading ? "Memproses..." : "Masuk"}</span>
            </button>
          </form>

          <div className="pt-4 border-t border-brand-latte/50 space-y-3 text-center text-xs">
            <p className="text-brand-coffeeMuted">
              Belum punya akun?{" "}
              <Link href="/register" className="font-bold text-brand-caramel hover:underline">
                Daftar Sekarang
              </Link>
            </p>
            <Link
              href="/admin/login"
              className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-brand-coffeeMuted hover:text-brand-coffee"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-brand-caramel" />
              <span>Masuk sebagai Admin</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-brand-cream" />}>
      <LoginForm />
    </Suspense>
  );
}
