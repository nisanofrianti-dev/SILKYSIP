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
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const productId = typeof body?.productId === "string" ? body.productId : "";
  const movementType = body?.movementType as "in" | "out" | "adjustment";
  const quantity = Number(body?.quantity);
  const description = sanitizeText(String(body?.description ?? ""), 250);

  if (
    !productId ||
    !["in", "out", "adjustment"].includes(movementType) ||
    !Number.isInteger(quantity)
  ) {
    return NextResponse.json({ error: "Data penyesuaian stok tidak valid" }, { status: 400 });
  }

  const { data, error } = await supabase.rpc("adjust_product_stock", {
    p_product_id: productId,
    p_movement_type: movementType,
    p_quantity: quantity,
    p_description: description,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ success: true, result: data });
}
