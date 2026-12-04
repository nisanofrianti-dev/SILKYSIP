import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { sanitizeText } from "@/lib/utils";

export async function POST(req: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase belum dikonfigurasi" }, { status: 503 });
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Koneksi Supabase gagal" }, { status: 500 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Silakan login untuk checkout" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const recipientName = sanitizeText(String(body?.recipientName ?? ""), 120);
  const phone = sanitizeText(String(body?.phone ?? ""), 30);
  const province = sanitizeText(String(body?.province ?? ""), 80);
  const city = sanitizeText(String(body?.city ?? ""), 80);
  const district = sanitizeText(String(body?.district ?? ""), 80);
  const postalCode = sanitizeText(String(body?.postalCode ?? ""), 20);
  const streetAddress = sanitizeText(String(body?.address ?? ""), 400);
  const notes = sanitizeText(String(body?.notes ?? ""), 400);

  if (!recipientName || !phone || !province || !city || !district || !postalCode || !streetAddress) {
    return NextResponse.json(
      { error: "Mohon lengkapi seluruh data alamat dan penerima pengiriman" },
      { status: 400 }
    );
  }

  const fullAddress = `${streetAddress}, Kec. ${district}, ${city}, ${province} ${postalCode}`;

  const { data, error } = await supabase.rpc("create_order_from_cart", {
    p_recipient_name: recipientName,
    p_phone: phone,
    p_province: province,
    p_city: city,
    p_district: district,
    p_postal_code: postalCode,
    p_shipping_address: fullAddress,
    p_notes: notes,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ success: true, order: data });
}
