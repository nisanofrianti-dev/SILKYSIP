"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { ShieldCheck, Loader2, ArrowLeft, Eye, EyeOff } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useToast } from "@/components/ToastProvider";

function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/admin";
  const toast = useToast();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const supabase = createClient();
    if (!supabase) {
      toast.error("Supabase belum dikonfigurasi");
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error || !data.user) {
        toast.error("Login Admin Gagal", error?.message || "Kredensial tidak valid");
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", data.user.id)
        .single();

      if (profileError?.code === "42501") {
        toast.error(
          "Izin Tabel Supabase Belum Aktif",
          "Jalankan query GRANT pada Section 7 di supabase/migrations/001_initial_schema.sql melalui Supabase SQL Editor."
        );
        return;
      }

      if (!profile || profile.role !== "admin") {
        await supabase.auth.signOut();
        toast.error(
          "Akses Ditolak",
          "Akun ini bukan administrator. Silakan masuk melalui halaman pelanggan."
        );
        return;
      }

      toast.success("Login Admin Berhasil");
      router.push(nextPath);
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-brand-coffee flex flex-col justify-center py-12 px-4">
      <div className="max-w-md w-full mx-auto space-y-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-bold text-brand-cream/75 hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Toko</span>
        </Link>

        <div className="bg-brand-cream rounded-3xl p-8 border border-brand-caramel/30 shadow-2xl space-y-6">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-brand-caramel flex items-center justify-center text-white shadow-warm">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h1 className="font-serif text-2xl font-bold text-brand-coffee">
              Portal Admin SILKY &amp; SIP
            </h1>
            <p className="text-xs text-brand-coffeeMuted">
              Validasi role administrator terproteksi langsung oleh database Supabase.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-brand-coffee mb-1.5">
                Email Admin
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@silkysip.com"
                className="w-full rounded-2xl border border-brand-latte bg-white px-4 py-3 text-sm text-brand-coffee focus:outline-none focus:border-brand-caramel"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-brand-coffee mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-2xl border border-brand-latte bg-white pl-4 pr-11 py-3 text-sm text-brand-coffee focus:outline-none focus:border-brand-caramel"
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
              className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-brand-caramel text-white py-3.5 text-sm font-bold hover:bg-brand-caramelDark transition-all cursor-pointer disabled:opacity-60"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
              <span>{loading ? "Memverifikasi..." : "Masuk Portal Admin"}</span>
            </button>
          </form>

          <div className="pt-4 border-t border-brand-latte text-center text-xs text-brand-coffeeMuted">
            Bukan admin?{" "}
            <Link href="/login" className="font-bold text-brand-caramel hover:underline">
              Login Pelanggan
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-brand-coffee" />}>
      <AdminLoginForm />
    </Suspense>
  );
}
