import Link from "next/link";
import { Coffee, MessageCircle, QrCode, Sparkles, Truck } from "lucide-react";
import type { Product, StoreSettings } from "@/types/database";
import { buildWhatsAppUrl, formatRupiah } from "@/lib/utils";

interface FooterProps {
  settings: StoreSettings;
  products: Product[];
}

export function Footer({ settings, products }: FooterProps) {
  const waUrl = buildWhatsAppUrl(
    settings.whatsapp_number,
    `Halo Admin ${settings.store_name}, saya ingin bertanya tentang menu SILKY & SIP.`
  );

  return (
    <footer className="bg-brand-coffee text-brand-cream pt-16 pb-12 border-t border-brand-coffeeLight mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 pb-12 border-b border-brand-cream/10">
          {/* Col 1: Brand Info */}
          <div className="md:col-span-1 space-y-4">
            <div className="flex items-center gap-3">
              {settings.logo_url ? (
                <img
                  src={settings.logo_url}
                  alt={settings.store_name}
                  className="w-10 h-10 rounded-2xl object-cover border border-brand-cream/20"
                />
              ) : (
                <div className="w-10 h-10 rounded-2xl bg-brand-caramel flex items-center justify-center text-white">
                  <Coffee className="w-5 h-5" />
                </div>
              )}
              <span className="font-serif text-2xl font-bold tracking-tight text-brand-cream">
                {settings.store_name || "SILKY & SIP"}
              </span>
            </div>
            <p className="text-xs text-brand-cream/70 leading-relaxed">
              {settings.store_info}
            </p>
            <div className="flex items-center gap-3">
              {waUrl ? (
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Chat WhatsApp Admin"
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-brand-coffeeLight text-brand-amber hover:bg-brand-caramel hover:text-white transition-colors text-xs font-semibold"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>WhatsApp Admin</span>
                </a>
              ) : (
                <span className="text-[11px] text-brand-cream/50">
                  WhatsApp Admin tersedia setelah dikonfigurasi di Pengaturan.
                </span>
              )}
            </div>
          </div>

          {/* Col 2: Navigasi Cepat */}
          <div>
            <h4 className="text-sm font-bold uppercase tracking-wider text-brand-amber mb-4">
              Navigasi
            </h4>
            <ul className="space-y-2 text-sm text-brand-cream/75">
              <li>
                <Link href="/" className="hover:text-white transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/catalog" className="hover:text-white transition-colors">
                  Katalog Menu
                </Link>
              </li>
              <li>
                <Link href="/custom" className="hover:text-white transition-colors">
                  Custom Treat Studio
                </Link>
              </li>
              <li>
                <Link href="/ai-assistant" className="hover:text-white transition-colors">
                  AI Taste Architect
                </Link>
              </li>
              <li>
                <Link href="/cart" className="hover:text-white transition-colors">
                  Keranjang &amp; Checkout
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 3: Menu Unggulan (Konsisten dengan Database) */}
          <div>
            <h4 className="text-sm font-bold uppercase tracking-wider text-brand-amber mb-4">
              Menu Unggulan
            </h4>
            <ul className="space-y-2 text-sm text-brand-cream/75">
              {products.slice(0, 5).map((p) => (
                <li key={p.id}>
                  <Link href={`/catalog/${p.slug}`} className="hover:text-white transition-colors">
                    {p.name} ({formatRupiah(p.price)})
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 4: Layanan & Pemesanan */}
          <div className="space-y-3">
            <h4 className="text-sm font-bold uppercase tracking-wider text-brand-amber mb-4">
              Layanan &amp; Keunggulan
            </h4>
            <ul className="space-y-2.5 text-xs text-brand-cream/80 leading-relaxed">
              <li className="flex items-start gap-2.5">
                <Sparkles className="w-4 h-4 text-brand-amber shrink-0 mt-0.5" />
                <span>Diracik segar setiap hari dengan vanilla bean alami &amp; kopi pilihan.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Truck className="w-4 h-4 text-brand-amber shrink-0 mt-0.5" />
                <span>
                  {settings.shipping_cost > 0
                    ? `Pengiriman cepat & aman, gratis ongkir min. belanja Rp 35.000 (reguler ${formatRupiah(settings.shipping_cost)}).`
                    : "Pengiriman aman & rapi dengan pelacakan status pesanan secara real-time."}
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <QrCode className="w-4 h-4 text-brand-amber shrink-0 mt-0.5" />
                <span>Pembayaran praktis &amp; aman via QRIS resmi toko.</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Copyright */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-brand-cream/60 gap-4">
          <p>&copy; 2026 {settings.store_name || "SILKY & SIP"}. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <Link href="/catalog" className="hover:text-white transition-colors">
              Katalog Produk
            </Link>
            <span>•</span>
            <Link href="/admin/login" className="hover:text-white underline">
              Portal Admin
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
