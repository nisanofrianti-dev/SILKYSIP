"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  LayoutDashboard,
  Package,
  Boxes,
  ClipboardList,
  CreditCard,
  Truck,
  Star,
  BarChart3,
  Settings,
  LogOut,
  Coffee,
  Menu,
  X,
  ExternalLink,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Profile, StoreSettings } from "@/types/database";
import { cn } from "@/lib/utils";
import { useToast } from "./ToastProvider";

interface AdminShellProps {
  profile: Profile;
  settings: StoreSettings;
  children: React.ReactNode;
}

const ADMIN_NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/catalog", label: "Kelola Katalog", icon: Package },
  { href: "/admin/stock", label: "Kelola Stok", icon: Boxes },
  { href: "/admin/orders", label: "Pemesanan", icon: ClipboardList },
  { href: "/admin/payments", label: "Pembayaran", icon: CreditCard },
  { href: "/admin/shipping", label: "Pengiriman", icon: Truck },
  { href: "/admin/reviews", label: "Ulasan", icon: Star },
  { href: "/admin/reports", label: "Laporan Penjualan", icon: BarChart3 },
  { href: "/admin/settings", label: "Pengaturan", icon: Settings },
];

export function AdminShell({ profile, settings, children }: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const toast = useToast();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  async function handleLogout() {
    const supabase = createClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    toast.success("Admin telah keluar");
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-brand-cream flex flex-col lg:flex-row">
      {/* Mobile Header */}
      <div className="lg:hidden sticky top-0 z-40 bg-brand-coffee text-brand-cream px-4 h-16 flex items-center justify-between">
        <Link href="/admin" className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-brand-caramel flex items-center justify-center text-white">
            <Coffee className="w-4 h-4" />
          </div>
          <div>
            <span className="font-serif text-base font-bold block leading-none">
              {settings.store_name}
            </span>
            <span className="text-[10px] uppercase tracking-widest text-brand-amber">
              Admin Portal
            </span>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen((v) => !v)}
          className="p-2 rounded-xl bg-brand-coffeeLight text-white"
          aria-label="Toggle Admin Menu"
        >
          {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-72 bg-brand-coffee text-brand-cream flex flex-col transition-transform duration-300 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0",
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="p-6 border-b border-brand-coffeeLight flex items-center justify-between">
          <Link href="/admin" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-brand-caramel flex items-center justify-center text-white shadow-warm">
              <Coffee className="w-5 h-5" />
            </div>
            <div>
              <span className="font-serif text-lg font-bold text-white block leading-none">
                {settings.store_name}
              </span>
              <span className="text-[10px] tracking-[0.2em] uppercase text-brand-amber font-semibold">
                Admin Dashboard
              </span>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-brand-cream/70 hover:bg-brand-coffeeLight"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 py-4 bg-brand-coffeeLight/50 border-b border-brand-coffeeLight">
          <p className="text-xs font-bold text-white truncate">{profile.full_name || "Admin"}</p>
          <p className="text-[11px] text-brand-amber truncate">{profile.email}</p>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/admin"
                ? pathname === "/admin"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={cn(
                  "flex items-center gap-3 px-4 py-2.5 rounded-2xl text-sm font-semibold transition-all",
                  active
                    ? "bg-brand-caramel text-white shadow-warm"
                    : "text-brand-cream/75 hover:bg-brand-coffeeLight hover:text-white"
                )}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}

          <div className="pt-4 mt-4 border-t border-brand-coffeeLight">
            <Link
              href="/"
              className="flex items-center gap-3 px-4 py-2.5 rounded-2xl text-sm font-semibold text-brand-cream/75 hover:bg-brand-coffeeLight hover:text-white"
            >
              <ExternalLink className="w-4 h-4 text-brand-amber" />
              <span>Lihat Toko</span>
            </Link>
          </div>
        </nav>

        <div className="p-4 border-t border-brand-coffeeLight">
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold text-rose-200 bg-rose-950/60 hover:bg-rose-900 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Keluar Admin</span>
          </button>
        </div>
      </aside>

      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-[1500px] w-full mx-auto">
        {children}
      </main>
    </div>
  );
}
