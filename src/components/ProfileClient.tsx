"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Camera, KeyRound, Loader2, LogOut, Save } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Order, Profile } from "@/types/database";
import { formatDateShort, formatRupiah, getOrderStatusColor, getPaymentStatusColor } from "@/lib/utils";
import { useToast } from "./ToastProvider";

interface ProfileClientProps {
  profile: Profile;
  recentOrders: Order[];
}

export function ProfileClient({ profile, recentOrders }: ProfileClientProps) {
  const router = useRouter();
  const toast = useToast();

  const [fullName, setFullName] = useState(profile.full_name || "");
  const [phone, setPhone] = useState(profile.phone || "");
  const [address, setAddress] = useState(profile.address || "");
  const [avatarUrl, setAvatarUrl] = useState(profile.avatar_url || "");
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPass, setSavingPass] = useState(false);

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const supabase = createClient();
    if (!supabase) return;

    setUploadingAvatar(true);
    try {
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const path = `${profile.id}/avatar-${Date.now()}.${ext}`;
      const { error: uploadErr } = await supabase.storage
        .from("profile-images")
        .upload(path, file, { upsert: true });

      if (uploadErr) {
        toast.error("Gagal mengunggah foto profil", uploadErr.message);
        return;
      }

      const { data: pub } = supabase.storage
        .from("profile-images")
        .getPublicUrl(path);

      await supabase
        .from("profiles")
        .update({ avatar_url: pub.publicUrl })
        .eq("id", profile.id);

      setAvatarUrl(pub.publicUrl);
      toast.success("Foto profil diperbarui");
      router.refresh();
    } finally {
      setUploadingAvatar(false);
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    const supabase = createClient();
    if (!supabase) return;

    setSavingProfile(true);
    try {
      const { error } = await supabase
        .from("profiles")
        .update({
          full_name: fullName.trim(),
          phone: phone.trim(),
          address: address.trim(),
        })
        .eq("id", profile.id);

      if (error) {
        toast.error("Gagal menyimpan profil", error.message);
        return;
      }

      toast.success("Profil berhasil diperbarui");
      router.refresh();
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    if (newPassword.length < 6) {
      toast.error("Password minimal 6 karakter");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("Konfirmasi password tidak cocok");
      return;
    }

    const supabase = createClient();
    if (!supabase) return;

    setSavingPass(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) {
        toast.error("Gagal mengubah password", error.message);
        return;
      }
      setNewPassword("");
      setConfirmPassword("");
      toast.success("Password berhasil diubah");
    } finally {
      setSavingPass(false);
    }
  }

  async function handleLogout() {
    const supabase = createClient();
    if (supabase) await supabase.auth.signOut();
    toast.success("Anda telah keluar");
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-brand-caramel">
            Akun Pelanggan
          </span>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-brand-coffee">
            Profil &amp; Keamanan
          </h1>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold hover:bg-rose-100 cursor-pointer self-start"
        >
          <LogOut className="w-4 h-4" />
          <span>Logout</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Profile Form */}
        <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-8 border border-brand-latte/70 shadow-soft space-y-6">
          <div className="flex items-center gap-5">
            <div className="relative w-20 h-20 rounded-3xl bg-brand-ivory border border-brand-latte overflow-hidden flex items-center justify-center shrink-0">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={fullName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="font-serif text-2xl font-bold text-brand-caramel">
                  {(fullName || "U").slice(0, 1).toUpperCase()}
                </span>
              )}
              <label className="absolute bottom-1 right-1 w-7 h-7 rounded-full bg-brand-coffee text-white flex items-center justify-center cursor-pointer shadow-sm hover:bg-brand-caramel">
                {uploadingAvatar ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Camera className="w-3.5 h-3.5" />
                )}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarChange}
                  className="hidden"
                />
              </label>
            </div>
            <div>
              <h2 className="font-serif text-lg font-bold text-brand-coffee">
                {fullName || "Pelanggan"}
              </h2>
              <p className="text-xs text-brand-coffeeMuted">{profile.email}</p>
            </div>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-brand-coffee mb-1.5">
                Nama Lengkap
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-2xl border border-brand-latte bg-brand-cream/50 px-4 py-2.5 text-sm focus:outline-none focus:border-brand-caramel"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-brand-coffee mb-1.5">
                Email
              </label>
              <input
                type="email"
                disabled
                value={profile.email}
                className="w-full rounded-2xl border border-brand-latte bg-brand-ivory/60 px-4 py-2.5 text-sm text-brand-coffeeMuted"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-brand-coffee mb-1.5">
                Nomor Telepon / WhatsApp
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="08xxxxxxxxxx"
                className="w-full rounded-2xl border border-brand-latte bg-brand-cream/50 px-4 py-2.5 text-sm focus:outline-none focus:border-brand-caramel"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-brand-coffee mb-1.5">
                Alamat Lengkap
              </label>
              <textarea
                rows={3}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Alamat pengiriman utama Anda..."
                className="w-full rounded-2xl border border-brand-latte bg-brand-cream/50 px-4 py-2.5 text-sm focus:outline-none focus:border-brand-caramel"
              />
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="inline-flex items-center gap-2 rounded-full bg-brand-coffee text-white px-6 py-3 text-xs font-bold hover:bg-brand-coffeeLight cursor-pointer disabled:opacity-60"
            >
              {savingProfile ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              <span>Simpan Profil</span>
            </button>
          </form>
        </div>

        {/* Right: Change Password + Order History */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-3xl p-6 border border-brand-latte/70 shadow-soft space-y-4">
            <h2 className="font-serif text-lg font-bold text-brand-coffee flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-brand-caramel" />
              <span>Ubah Password</span>
            </h2>

            <form onSubmit={handleChangePassword} className="space-y-3">
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Password baru (min. 6 karakter)"
                className="w-full rounded-2xl border border-brand-latte bg-brand-cream/50 px-4 py-2.5 text-sm focus:outline-none focus:border-brand-caramel"
              />
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Konfirmasi password baru"
                className="w-full rounded-2xl border border-brand-latte bg-brand-cream/50 px-4 py-2.5 text-sm focus:outline-none focus:border-brand-caramel"
              />
              <button
                type="submit"
                disabled={savingPass}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-brand-caramel text-white py-2.5 text-xs font-bold hover:bg-brand-caramelDark cursor-pointer disabled:opacity-60"
              >
                {savingPass && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Perbarui Password</span>
              </button>
            </form>
          </div>

          <div className="bg-white rounded-3xl p-6 border border-brand-latte/70 shadow-soft space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-lg font-bold text-brand-coffee">
                Riwayat Pesanan
              </h2>
              <Link
                href="/orders"
                className="text-xs font-bold text-brand-caramelDark hover:underline"
              >
                Semua →
              </Link>
            </div>

            {recentOrders.length === 0 ? (
              <p className="text-xs text-brand-coffeeMuted">
                Belum ada riwayat pesanan.
              </p>
            ) : (
              <div className="space-y-2.5">
                {recentOrders.map((o) => {
                  const isCancelled = o.order_status === "Dibatalkan";
                  const isRejected = !isCancelled && o.payment_status === "Ditolak";
                  return (
                    <Link
                      key={o.id}
                      href="/orders"
                      className={`block rounded-2xl border p-3 transition-colors ${
                        isCancelled || isRejected
                          ? "border-rose-200 bg-rose-50/40 hover:border-rose-300"
                          : "border-brand-latte/50 hover:border-brand-caramel"
                      }`}
                    >
                      <div className="flex justify-between text-xs font-bold text-brand-coffee">
                        <span className={isCancelled ? "line-through text-brand-coffeeMuted" : ""}>
                          {o.order_number}
                        </span>
                        <span className={isCancelled ? "text-brand-coffeeMuted" : ""}>
                          {formatRupiah(o.total)}
                        </span>
                      </div>
                      <div className="flex justify-between items-center mt-1 text-[10px]">
                        <span className="text-brand-coffeeMuted">
                          {formatDateShort(o.created_at)}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full font-bold border ${
                            isRejected
                              ? getPaymentStatusColor("Ditolak")
                              : getOrderStatusColor(o.order_status)
                          }`}
                        >
                          {isRejected ? "Ditolak" : o.order_status}
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
