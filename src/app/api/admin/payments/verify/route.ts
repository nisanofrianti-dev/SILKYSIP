import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { sanitizeText } from "@/lib/utils";

export async function POST(req: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase belum dikonfigurasi" }, { status: 503 });
  }

  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: "Server error" }, { status: 500 });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (!profile || profile.role !== "admin") {
    return NextResponse.json({ error: "Forbidden: hanya admin" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const orderId = typeof body?.orderId === "string" ? body.orderId : "";
  const action = body?.action === "approve" ? "approve" : body?.action === "reject" ? "reject" : "";
  const rejectionReason = sanitizeText(String(body?.rejectionReason ?? ""), 300);

  if (!orderId || !action) {
    return NextResponse.json({ error: "Parameter tidak valid" }, { status: 400 });
  }

  const { data, error } = await supabase.rpc("verify_order_payment", {
    p_order_id: orderId,
    p_action: action,
    p_rejection_reason: rejectionReason,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ success: true, result: data });
}
