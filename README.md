# SILKY & SIP — Full-Stack E-Commerce Artisanal Dessert & Coffee

Website e-commerce full-stack untuk **SILKY & SIP** (*Lembut di lidah, Manis Bersua Serasi*) yang dibangun menggunakan **Next.js App Router**, **TypeScript**, **Tailwind CSS**, dan **Supabase** (PostgreSQL, Authentication, Storage, RLS, dan RPC Transaksional).

## Fitur Utama

### 1. Customer (Pengguna)
- **Landing Page & Custom Studio**: Hero section interaktif dengan **Vanta.js NET** (fallback WebGL otomatis), katalog Signature Creations, 5 animasi **Lottie** lazy-loaded, serta **Custom Treat Studio**.
- **Dashboard Pengguna (`/dashboard`)**: Bento Grid berisi promo toko, pesanan aktif, produk unggulan & best seller, kategori, rekomendasi, dan riwayat transaksi.
- **Katalog Dinamis (`/catalog` & `/catalog/[slug]`)**: Pencarian dengan debounce, filter kategori, sorting harga/popularitas/rating, detail produk, dan validasi stok real-time.
- **Keranjang Persisten (`/cart`)**: Tersimpan di database Supabase per akun pengguna dengan validasi stok otomatis.
- **Checkout & Pemesanan (`/checkout` & `/orders`)**: Pengisian alamat lengkap, kalkulasi ongkos kirim otomatis dari `store_settings` (gratis ongkir min. Rp 35.000), serta RPC transaksional `create_order_from_cart`.
- **Pembayaran QRIS (`/payment/[orderId]`)**: Menampilkan QRIS resmi toko yang diatur admin, upload bukti transfer ke Supabase Storage (`payment-proofs`), dan verifikasi manual oleh admin (dengan struktur `PaymentGatewayAdapter` yang siap diintegrasikan ke gateway QRIS dinamis).
- **AI Taste Architect (`/ai-assistant`)**: Asisten AI server-side (`/api/ai-assistant`) menggunakan konteks katalog real-time dari Supabase, riwayat percakapan tersimpan, typing indicator, dan quick suggestions.
- **Pelacakan Pengiriman (`/shipping/[orderId]`)**: Timeline 5 tahap (*Menunggu diproses → Pesanan diproses → Siap dikirim → Dalam pengiriman → Pesanan diterima*), info kurir, resi, dan riwayat status.
- **Ulasan Terverifikasi (`/reviews`)**: Rating 1–5 bintang, komentar, dan upload foto ulasan khusus pengguna yang telah menyelesaikan pembelian.
- **Profil (`/profile`)** & **WhatsApp Click to Chat** dengan pesan otomatis nomor pesanan atau nama produk.

### 2. Admin
- **Dashboard Admin (`/admin`)**: Bento Grid KPI real-time, diagram penjualan & transaksi Recharts, produk terlaris, pesanan terbaru, dan aktivitas stok.
- **Kelola Katalog (`/admin/catalog`)**: CRUD produk, upload foto ke bucket `product-images`, toggle aktif & unggulan.
- **Kelola Stok (`/admin/stock`)**: Penambahan/pengurangan/penyesuaian stok via RPC `adjust_product_stock` (mencegah stok negatif & pengurangan ganda), peringatan stok menipis, dan riwayat mutasi stok.
- **Kelola Pemesanan (`/admin/orders`)**: Filter, pencarian, paginasi, detail pesanan, serta pembaruan status sesuai alur transaksi yang valid.
- **Kelola Pembayaran (`/admin/payments`)**: Preview & perbesar bukti bayar (signed URL), verifikasi pembayaran (`verify_order_payment` RPC yang memotong stok secara atomik), atau tolak dengan alasan.
- **Kelola Pengiriman (`/admin/shipping`)**: Input nama kurir, nomor resi, dan pembaruan status pengiriman.
- **Kelola Ulasan (`/admin/reviews`)**: Moderasi visibilitas ulasan dan statistik rating per produk.
- **Laporan Penjualan (`/admin/reports`)**: 4 diagram **Recharts** (Line Chart, Bar Chart, Pie Chart, Area Chart), filter rentang tanggal, KPI omzet, dan export **CSV** dari data transaksi valid di Supabase.
- **Pengaturan Toko (`/admin/settings`)**: Pengaturan nama toko, logo, QRIS resmi toko, nomor WhatsApp admin, ongkos kirim default, batas minimum stok, dan teks promo.

---

## Panduan Konfigurasi Supabase

1. Buat project baru di [Supabase Dashboard](https://supabase.com/dashboard).
2. Buka menu **SQL Editor**, lalu salin dan jalankan seluruh isi file [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql).
   - Migration ini otomatis membuat 14 tabel relasional, trigger auto-profile & proteksi role escalation, 3 fungsi RPC transaksional (`create_order_from_cart`, `verify_order_payment`, `adjust_product_stock`), seluruh policy RLS, 5 Storage buckets (`product-images`, `profile-images`, `payment-proofs`, `review-images`, `store-assets`), serta seed kategori & produk awal:
     - **Silky Pudding Caramel** (`Rp 10.000`)
     - **Coffee Dalgona** (`Rp 15.000`)
     - **Bundling Package** (`Rp 23.000`)
3. **Menetapkan Akun Admin Pertama**:
   - Daftarkan akun melalui halaman `/register` terlebih dahulu (default role selalu `customer`).
   - Buka **Supabase SQL Editor** dan jalankan perintah berikut untuk menjadikan akun tersebut sebagai admin:
     ```sql
     UPDATE public.profiles
     SET role = 'admin'
     WHERE email = 'email-admin-anda@domain.com';
     ```
4. **Konfigurasi Redirect URL Auth**:
   - Di Supabase Dashboard → **Authentication → URL Configuration**:
     - **Site URL**: `https://domain-vercel-anda.vercel.app` (atau `http://localhost:3000` untuk lokal)
     - **Redirect URLs**: tambahkan `http://localhost:3000/auth/callback` dan `https://domain-vercel-anda.vercel.app/auth/callback`

---

## Panduan Konfigurasi Environment Variables & API AI

Salin `.env.example` menjadi `.env.local` di folder utama project. Di Windows PowerShell:

```powershell
Copy-Item .env.example .env.local
```

Isi `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` menggunakan nilai **Project URL** dan **publishable/anon key** dari Supabase Dashboard → **Project Settings → API**. Nilai URL Supabase dimasukkan pada `NEXT_PUBLIC_SUPABASE_URL` di file `.env.local` (atau sebagai environment variable project di Vercel).

Isi nilai berikut:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-or-anon-key
SUPABASE_SECRET_KEY=your-supabase-service-role-or-secret-key

# Gemini AI Assistant (server-side only)
GEMINI_API_KEY=your-gemini-api-key
AI_API_URL=https://generativelanguage.googleapis.com/v1beta/openai/chat/completions
AI_MODEL=gemini-3.8-flash

NEXT_PUBLIC_APP_URL=http://localhost:3000
```

> **Catatan**: Kunci Supabase hanya untuk database dan autentikasi; kunci tersebut tidak dapat menggantikan API key model AI. Buat Gemini API key di [Google AI Studio](https://aistudio.google.com/apikey), lalu simpan sebagai `GEMINI_API_KEY` hanya di environment server (`.env.local` atau environment variables Vercel). Jangan gunakan prefix `NEXT_PUBLIC_` dan jangan commit `.env.local` ke GitHub. Untuk menggunakan provider lain, sesuaikan route server dan variabel provider yang digunakan.

---

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000).

---

## Panduan Deployment ke Vercel

1. Push seluruh kode ke repository GitHub (pastikan `.env.local` tetap ter-ignore oleh `.gitignore`).
2. Buka [Vercel Dashboard](https://vercel.com), klik **Add New → Project**, dan import repository GitHub Anda.
3. Di menu **Environment Variables** pada Vercel, tambahkan seluruh variabel dari `.env.example`:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `SUPABASE_SECRET_KEY`
   - `GEMINI_API_KEY`
   - `AI_API_URL`
   - `AI_MODEL`
   - `NEXT_PUBLIC_APP_URL` (isi dengan URL production Vercel Anda, mis. `https://silky-and-sip.vercel.app`)
4. Klik **Deploy**.
5. Setelah live, pastikan domain Vercel sudah ditambahkan pada **Supabase Auth → URL Configuration → Redirect URLs** (`https://domain-anda.vercel.app/auth/callback`), lalu login ke `/admin/login` untuk mengunggah **Logo Toko**, **QRIS Pembayaran**, dan mengatur **Nomor WhatsApp Admin** melalui menu **Pengaturan**.
