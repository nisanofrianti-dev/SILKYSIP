"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  Coffee,
  ShoppingBag,
  Sparkles,
  Bot,
  Menu,
  X,
  LayoutDashboard,
  LogIn,
  ShieldCheck,
} from "lucide-react";
import type { Profile, StoreSettings } from "@/types/database";
import { cn } from "@/lib/utils";

interface NavbarProps {
  settings: StoreSettings;
  profile: Profile | null;
  cartCount: number;
}

export function Navbar({ settings, profile, cartCount }: NavbarProps) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { href: "/", label: "Home", icon: null },
    { href: "/catalog", label: "Shop / Catalog", icon: null },
    { href: "/custom", label: "Custom Studio", icon: Sparkles },
    { href: "/ai-assistant", label: "AI Assistant", icon: Bot },
  ];

  return (
    <>
      {/* Top Announcement Bar */}
      <div className="bg-brand-coffee text-brand-cream/90 text-xs py-2 px-4 text-center font-medium tracking-wide flex justify-center items-center gap-2">
        <span className="inline-block w-2 h-2 rounded-full bg-brand-amber animate-pulse shrink-0" />
        <span className="truncate max-w-4xl">
          <strong>Promo Spesial:</strong> {settings.promo_text}
        </span>
      </div>

      {/* Navigation Header */}
      <header className="sticky top-0 z-40 bg-brand-cream/90 backdrop-blur-md border-b border-brand-latte/40 transition-all duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-20">
            {/* Brand Logo */}
            <Link href="/" className="flex items-center gap-3 group shrink-0">
              {settings.logo_url ? (
                <img
                  src={settings.logo_url}
                  alt={settings.store_name}
                  className="w-11 h-11 rounded-2xl object-cover shadow-warm border border-brand-latte"
                />
              ) : (
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-brand-caramel to-brand-coffee flex items-center justify-center text-white shadow-warm group-hover:scale-105 transition-transform duration-300">
                  <Coffee className="w-5 h-5" />
                </div>
              )}
              <div>
                <span className="font-serif text-xl sm:text-2xl font-bold tracking-tight text-brand-coffee block leading-none">
                  {settings.store_name || "SILKY & SIP"}
                </span>
                <span className="text-[10px] tracking-[0.25em] uppercase text-brand-caramel font-semibold block mt-0.5">
                  Artisanal Indulgence
                </span>
              </div>
            </Link>

            {/* Desktop Navigation Links */}
            <nav className="hidden md:flex items-center gap-1 lg:gap-2">
              {navItems.map((item) => {
                const isActive =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.href);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "px-4 py-2 rounded-full text-sm font-semibold transition-colors inline-flex items-center gap-1.5",
                      isActive
                        ? "bg-brand-coffee text-white shadow-sm"
                        : "text-brand-coffee/80 hover:text-brand-coffee hover:bg-brand-ivory"
                    )}
                  >
                    {Icon && (
                      <Icon
                        className={cn(
                          "w-3.5 h-3.5",
                          isActive ? "text-brand-amber" : "text-brand-caramel"
                        )}
                      />
                    )}
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            {/* Right Action Buttons */}
            <div className="flex items-center gap-2 sm:gap-3">
              {/* Cart Pill */}
              <Link
                href="/cart"
                className="relative inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-full bg-white border border-brand-latte/60 shadow-sm text-brand-coffee hover:border-brand-caramel hover:shadow-warm transition-all duration-200"
              >
                <ShoppingBag className="w-4 h-4 text-brand-caramel" />
                <span className="text-sm font-bold hidden sm:inline">Cart</span>
                {cartCount > 0 && (
                  <span className="inline-flex items-center justify-center min-w-5 h-5 px-1 text-[11px] font-bold text-white bg-brand-caramel rounded-full">
                    {cartCount}
                  </span>
                )}
              </Link>

              {/* Auth / Dashboard Pill */}
              {profile ? (
                <Link
                  href={profile.role === "admin" ? "/admin" : "/dashboard"}
                  className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 text-xs font-bold rounded-full bg-brand-ivory text-brand-coffee border border-brand-latte hover:border-brand-caramel transition-colors"
                >
                  {profile.role === "admin" ? (
                    <ShieldCheck className="w-3.5 h-3.5 text-brand-caramel" />
                  ) : (
                    <LayoutDashboard className="w-3.5 h-3.5 text-brand-caramel" />
                  )}
                  <span className="hidden sm:inline">
                    {profile.role === "admin" ? "Portal Admin" : "Dashboard"}
                  </span>
                </Link>
              ) : (
                <div className="flex items-center gap-1.5">
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 text-xs font-semibold rounded-full bg-brand-coffee text-white hover:bg-brand-coffeeLight transition-colors"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>Masuk</span>
                  </Link>
                  <Link
                    href="/admin/login"
                    title="Masuk Admin"
                    className="hidden sm:inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold rounded-full text-brand-coffeeMuted hover:text-brand-coffee hover:bg-brand-ivory transition-colors"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span className="hidden lg:inline">Admin</span>
                  </Link>
                </div>
              )}

              {/* Mobile Menu Button */}
              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-label="Toggle Menu"
                className="md:hidden w-10 h-10 rounded-xl bg-brand-ivory flex items-center justify-center text-brand-coffee focus:outline-none"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* Mobile Navigation Dropdown */}
          {mobileMenuOpen && (
            <div className="md:hidden py-4 border-t border-brand-latte/40 space-y-2">
              {navItems.map((item) => {
                const isActive =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.href);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={cn(
                      "flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold",
                      isActive
                        ? "bg-brand-coffee text-white"
                        : "text-brand-coffee hover:bg-brand-ivory"
                    )}
                  >
                    {Icon && <Icon className="w-4 h-4 text-brand-caramel" />}
                    <span>{item.label}</span>
                  </Link>
                );
              })}

              <Link
                href="/cart"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-brand-coffee hover:bg-brand-ivory"
              >
                <ShoppingBag className="w-4 h-4 text-brand-caramel" />
                <span>Keranjang ({cartCount})</span>
              </Link>

              {profile ? (
                <Link
                  href={profile.role === "admin" ? "/admin" : "/dashboard"}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-brand-ivory text-brand-coffee"
                >
                  <LayoutDashboard className="w-4 h-4 text-brand-caramel" />
                  <span>{profile.role === "admin" ? "Portal Admin" : "Dashboard Saya"}</span>
                </Link>
              ) : (
                <div className="grid grid-cols-2 gap-2 pt-2">
                  <Link
                    href="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold bg-brand-coffee text-white"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>Masuk</span>
                  </Link>
                  <Link
                    href="/admin/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold bg-brand-ivory text-brand-coffee border border-brand-latte"
                  >
                    <ShieldCheck className="w-4 h-4 text-brand-caramel" />
                    <span>Admin</span>
                  </Link>
                </div>
              )}
            </div>
          )}
        </div>
      </header>
    </>
  );
}
