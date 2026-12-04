"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  LayoutDashboard,
  Store,
  ShoppingCart,
  ClipboardList,
  Bot,
  QrCode,
  Truck,
  Star,
  User,
  LogOut,
  Coffee,
  Menu,
  X,
  Home,
  Sparkles,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Profile, StoreSettings } from "@/types/database";
import { cn } from "@/lib/utils";
import { useToast } from "./ToastProvider";

interface CustomerShellProps {
  profile: Profile;
  settings: StoreSettings;
  cartCount: number;
  children: React.ReactNode;
}

const CUSTOMER_NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/catalog", label: "Catalog", icon: Store },
  { href: "/cart", label: "Keranjang", icon: ShoppingCart },
  { href: "/orders", label: "Pemesanan", icon: ClipboardList },
  { href: "/ai-assistant", label: "AI Assistant", icon: Bot },
  { href: "/payment", label: "Pembayaran", icon: QrCode },
  { href: "/shipping", label: "Pengiriman", icon: Truck },
  { href: "/reviews", label: "Ulasan", icon: Star },
  { href: "/profile", label: "Profile", icon: User },
];

export function CustomerShell({
  profile,
  settings,
  cartCount,
  children,
}: CustomerShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const toast = useToast();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  async function handleLogout() {
    const supabase = createClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    toast.success("Berhasil keluar");
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-brand-cream flex flex-col lg:flex-row">
      {/* Mobile Header */}
      <div className="lg:hidden sticky top-0 z-40 bg-brand-cream/95 backdrop-blur-md border-b border-brand-latte px-4 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-caramel to-brand-coffee flex items-center justify-center text-white">
            <Coffee className="w-4 h-4" />
          </div>
          <span className="font-serif text-lg font-bold text-brand-coffee">
            {settings.store_name || "SILKY & SIP"}
          </span>
        </Link>
        <div className="flex items-center gap-2">
          <Link
            href="/cart"
            className="relative p-2 rounded-xl bg-white border border-brand-latte text-brand-coffee"
          >
            <ShoppingCart className="w-4 h-4 text-brand-caramel" />
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-brand-caramel text-white text-[10px] font-bold flex items-center justify-center">
                {cartCount}
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            className="p-2 rounded-xl bg-brand-ivory text-brand-coffee"
            aria-label="Toggle Menu"
          >
            {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-72 bg-white border-r border-brand-latte/70 flex flex-col transition-transform duration-300 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0",
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="p-6 border-b border-brand-latte/50 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-brand-caramel to-brand-coffee flex items-center justify-center text-white shadow-warm">
              <Coffee className="w-5 h-5" />
            </div>
            <div>
              <span className="font-serif text-lg font-bold text-brand-coffee block leading-none">
                {settings.store_name || "SILKY & SIP"}
              </span>
              <span className="text-[10px] tracking-[0.2em] uppercase text-brand-caramel font-semibold">
                Customer Space
              </span>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-brand-coffeeMuted hover:bg-brand-ivory"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* User summary */}
        <div className="px-5 py-4 bg-brand-ivory/60 border-b border-brand-latte/40 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-brand-caramel/15 border border-brand-caramel/30 flex items-center justify-center overflow-hidden shrink-0">
            {profile.avatar_url ? (
              <img
                src={profile.avatar_url}
                alt={profile.full_name}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="font-serif font-bold text-brand-caramel">
                {(profile.full_name || "U").slice(0, 1).toUpperCase()}
              </span>
            )}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-brand-coffee truncate">
              {profile.full_name || "Pelanggan"}
            </p>
            <p className="text-[11px] text-brand-coffeeMuted truncate">{profile.email}</p>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {CUSTOMER_NAV.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href ||
              (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`));

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={cn(
                  "flex items-center justify-between px-4 py-2.5 rounded-2xl text-sm font-semibold transition-all",
                  active
                    ? "bg-brand-coffee text-white shadow-soft"
                    : "text-brand-coffeeMuted hover:bg-brand-ivory hover:text-brand-coffee"
                )}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={cn(
                      "w-4 h-4",
                      active ? "text-brand-amber" : "text-brand-caramel"
                    )}
                  />
                  <span>{item.label}</span>
                </span>
                {item.href === "/cart" && cartCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-brand-caramel text-white">
                    {cartCount}
                  </span>
                )}
              </Link>
            );
          })}

          <div className="pt-4 mt-4 border-t border-brand-latte/50 space-y-1">
            <Link
              href="/custom"
              onClick={() => setSidebarOpen(false)}
              className={cn(
                "flex items-center gap-3 px-4 py-2.5 rounded-2xl text-sm font-semibold transition-all",
                pathname.startsWith("/custom")
                  ? "bg-brand-coffee text-white shadow-soft"
                  : "text-brand-coffeeMuted hover:bg-brand-ivory hover:text-brand-coffee"
              )}
            >
              <Sparkles
                className={cn(
                  "w-4 h-4",
                  pathname.startsWith("/custom") ? "text-brand-amber" : "text-brand-caramel"
                )}
              />
              <span>Custom Studio</span>
            </Link>
            <Link
              href="/"
              onClick={() => setSidebarOpen(false)}
              className="flex items-center gap-3 px-4 py-2.5 rounded-2xl text-sm font-semibold text-brand-coffeeMuted hover:bg-brand-ivory hover:text-brand-coffee"
            >
              <Home className="w-4 h-4 text-brand-caramel" />
              <span>Halaman Utama</span>
            </Link>
          </div>
        </nav>

        <div className="p-4 border-t border-brand-latte/50">
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Backdrop for mobile drawer */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-brand-coffee/40 backdrop-blur-xs lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-[1400px] w-full mx-auto">
        {children}
      </main>
    </div>
  );
}
