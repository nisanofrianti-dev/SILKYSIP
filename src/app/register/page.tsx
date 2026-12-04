"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Coffee, Loader2, UserPlus, ArrowLeft, Eye, EyeOff } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useToast } from "@/components/ToastProvider";

export default function RegisterPage() {
  const router = useRouter();
  const toast = useToast();

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 6) {
      toast.error("Password terlalu pendek", "Minimal 6 karakter.");
      return;
    }
    if (password !== confirmPassword) {
      toast.error("Konfirmasi tidak cocok", "Pastikan password dan konfirmasi sama.");
      return;
    }

    const supabase = createClient();
    if (!supabase) {
      toast.error(
        "Supabase Belum Dikonfigurasi",
        "Silakan lengkapi environment variables Supabase terlebih dahulu."
      );
      return;
    }

    setLoading(true);
    try {
      const origin = window.location.origin;
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: `${origin}/auth/callback?next=/dashboard`,
          data: {
            full_name: fullName.trim(),
            phone: phone.trim(),
          },
        },
      });

      if (error) {
        toast.error("Registrasi Gagal", error.message);
        return;
      }

      if (data.session) {
        toast.success("Akun berhasil dibuat!", "Selamat berbelanja di SILKY & SIP.");
        router.push("/dashboard");
        router.refresh();
      } else {
        toast.success(
          "Registrasi Berhasil",
          "Silakan periksa email Anda untuk verifikasi akun sebelum masuk."
        );
        router.push("/login");
      }
    } catch {
      toast.error("Terjadi kesalahan saat mendaftar");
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
              Buat Akun Baru
            </h1>
            <p className="text-xs text-brand-coffeeMuted">
              Bergabung bersama SILKY &amp; SIP untuk memesan dan melacak pesanan Anda.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-brand-coffee mb-1.5">
                Nama Lengkap
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Nama lengkap Anda"
                className="w-full rounded-2xl border border-brand-latte bg-brand-cream/50 px-4 py-3 text-sm text-brand-coffee focus:outline-none focus:border-brand-caramel"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-brand-coffee mb-1.5">
                Nomor WhatsApp / Telepon
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="08xxxxxxxxxx"
                className="w-full rounded-2xl border border-brand-latte bg-brand-cream/50 px-4 py-3 text-sm text-brand-coffee focus:outline-none focus:border-brand-caramel"
              />
            </div>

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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                    placeholder="Min. 6 karakter"
                    className="w-full rounded-2xl border border-brand-latte bg-brand-cream/50 pl-4 pr-10 py-3 text-sm text-brand-coffee focus:outline-none focus:border-brand-caramel"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Sembunyikan password" : "Lihat password"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-brand-coffeeMuted hover:text-brand-coffee cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-brand-coffee mb-1.5">
                  Konfirmasi
                </label>
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ulangi password"
                  className="w-full rounded-2xl border border-brand-latte bg-brand-cream/50 px-4 py-3 text-sm text-brand-coffee focus:outline-none focus:border-brand-caramel"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-brand-coffee text-white py-3.5 text-sm font-bold hover:bg-brand-coffeeLight transition-all cursor-pointer disabled:opacity-60"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
              <span>{loading ? "Mendaftar..." : "Daftar Sekarang"}</span>
            </button>
          </form>

          <div className="pt-4 border-t border-brand-latte/50 text-center text-xs text-brand-coffeeMuted">
            Sudah punya akun?{" "}
            <Link href="/login" className="font-bold text-brand-caramel hover:underline">
              Masuk di sini
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
