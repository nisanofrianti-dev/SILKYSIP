import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { CustomerShell } from "@/components/CustomerShell";
import { PaymentProofClient } from "@/components/PaymentProofClient";
import { requireCustomer } from "@/lib/supabase/auth";
import { getStoreSettings, getUserCartCount } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { getActivePaymentGateway } from "@/lib/payment-gateway";
import type { Order, Payment } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function OrderPaymentPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const { orderId } = await params;
  const session = await requireCustomer(`/payment/${orderId}`);
  const [settings, cartCount, supabase] = await Promise.all([
    getStoreSettings(),
    getUserCartCount(session.userId),
    createClient(),
  ]);

  if (!supabase) {
    notFound();
  }

  const [{ data: order }, { data: payment }] = await Promise.all([
    supabase
      .from("orders")
      .select("*")
      .eq("id", orderId)
      .eq("user_id", session.userId)
      .single(),
    supabase.from("payments").select("*").eq("order_id", orderId).single(),
  ]);

  if (!order || !payment) {
    notFound();
  }

  const gateway = getActivePaymentGateway();
  const intent = await gateway.createQrisIntent({
    orderId: order.id,
    orderNumber: order.order_number,
    amount: payment.amount,
    storeQrisImageUrl: settings.qris_image_url,
  });

  return (
    <CustomerShell profile={session.profile} settings={settings} cartCount={cartCount}>
      <div className="space-y-5">
        <Link
          href="/orders"
          className="inline-flex items-center gap-2 text-xs font-bold text-brand-coffeeMuted hover:text-brand-coffee"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Daftar Pesanan</span>
        </Link>

        <PaymentProofClient
          userId={session.userId}
          order={order as Order}
          payment={payment as Payment}
          settings={settings}
          instructions={intent.instructions}
        />
      </div>
    </CustomerShell>
  );
}
