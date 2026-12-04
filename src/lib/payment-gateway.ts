import type { PaymentStatus } from "@/types/database";

export interface QrisPaymentIntentInput {
  orderId: string;
  orderNumber: string;
  amount: number;
  storeQrisImageUrl: string;
}

export interface QrisPaymentIntentResult {
  provider: "manual_qris" | "midtrans" | "xendit";
  mode: "static_manual_verification" | "dynamic_gateway";
  qrImageUrl: string;
  qrString?: string;
  gatewayReference?: string;
  initialStatus: PaymentStatus;
  instructions: string[];
}

export interface PaymentGatewayAdapter {
  createQrisIntent(input: QrisPaymentIntentInput): Promise<QrisPaymentIntentResult>;
}

/**
 * Implementasi QRIS Toko (Manual Verification oleh Admin).
 * Siap diperluas ke provider resmi (Midtrans / Xendit / Doku) dengan
 * mengimplementasikan PaymentGatewayAdapter tanpa mengubah UI checkout/pembayaran.
 */
export class ManualStoreQrisGateway implements PaymentGatewayAdapter {
  async createQrisIntent(input: QrisPaymentIntentInput): Promise<QrisPaymentIntentResult> {
    return {
      provider: "manual_qris",
      mode: "static_manual_verification",
      qrImageUrl: input.storeQrisImageUrl,
      gatewayReference: `QRIS-STORE-${input.orderNumber}`,
      initialStatus: "Menunggu Pembayaran",
      instructions: [
        "Buka aplikasi e-wallet (GoPay, OVO, Dana, ShopeePay) atau mobile banking yang mendukung QRIS.",
        "Scan kode QRIS resmi SILKY & SIP yang tampil pada halaman ini.",
        `Masukkan nominal pembayaran tepat sesuai total tagihan (Rp ${input.amount.toLocaleString("id-ID")}).`,
        "Simpan tangkapan layar / bukti transfer lalu unggah pada formulir konfirmasi di bawah.",
        "Admin akan memverifikasi pembayaran Anda secara manual sebelum pesanan diproses.",
      ],
    };
  }
}

export function getActivePaymentGateway(): PaymentGatewayAdapter {
  return new ManualStoreQrisGateway();
}
