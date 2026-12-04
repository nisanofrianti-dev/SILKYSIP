import Link from "next/link";
import { Coffee, ArrowLeft, Store } from "lucide-react";

export default function NotFoundPage() {
  return (
    <div className="min-h-screen bg-pattern flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-brand-latte shadow-warm text-center space-y-5">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-brand-ivory border border-brand-latte flex items-center justify-center text-brand-caramel">
          <Coffee className="w-7 h-7" />
        </div>
        <div className="space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-brand-caramel">
            404 — Halaman Tidak Ditemukan
          </span>
          <h1 className="font-serif text-2xl font-bold text-brand-coffee">
            Ups, Sajian Ini Tidak Ada
          </h1>
          <p className="text-xs text-brand-coffeeMuted leading-relaxed">
            Halaman atau menu yang Anda cari mungkin telah dipindahkan atau sudah tidak tersedia.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Link
            href="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-brand-coffee text-white text-xs font-bold hover:bg-brand-coffeeLight transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Beranda</span>
          </Link>
          <Link
            href="/catalog"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-brand-ivory border border-brand-latte text-brand-coffee text-xs font-bold hover:border-brand-caramel transition-colors"
          >
            <Store className="w-4 h-4 text-brand-caramel" />
            <span>Lihat Katalog</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
