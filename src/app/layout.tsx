import type { Metadata } from "next";
import { Playfair_Display, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { ToastProvider } from "@/components/ToastProvider";

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  weight: ["400", "500", "600", "700", "800", "900"],
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["300", "400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "SILKY & SIP - Lembut di Lidah, Manis Bersua Serasi | Artisanal Dessert & Coffee",
  description:
    "E-Commerce resmi SILKY & SIP. Perpaduan lembut silky caramel pudding dan kesegaran whipped coffee dalgona artisan.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`${playfair.variable} ${jakarta.variable} scroll-smooth`}>
      <body className="bg-brand-cream text-brand-coffee min-h-screen flex flex-col font-sans selection:bg-brand-caramel selection:text-white antialiased">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
