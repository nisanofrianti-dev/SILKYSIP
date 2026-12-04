import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

async function getOrCreateCart(supabase: NonNullable<Awaited<ReturnType<typeof createClient>>>, userId: string) {
  const { data: existing } = await supabase
    .from("carts")
    .select("id")
    .eq("user_id", userId)
    .maybeSingle();

  if (existing) return existing.id;

  const { data: created, error } = await supabase
    .from("carts")
    .insert({ user_id: userId })
    .select("id")
    .single();

  if (error || !created) {
    throw new Error(error?.message || "Gagal membuat keranjang");
  }
  return created.id;
}

export async function GET() {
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
    return NextResponse.json({ error: "Silakan login terlebih dahulu" }, { status: 401 });
  }

  const cartId = await getOrCreateCart(supabase, user.id);
  const { data: items, error } = await supabase
    .from("cart_items")
    .select("*, product:products(*, category:categories(*))")
    .eq("cart_id", cartId)
    .order("created_at", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ cartId, items: items ?? [] });
}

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
    return NextResponse.json({ error: "Silakan login untuk menambahkan ke keranjang" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const productId = typeof body?.productId === "string" ? body.productId : "";
  const quantity = Number(body?.quantity ?? 1);
  const customization = body?.customization ?? null;

  if (!productId || !Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
    return NextResponse.json({ error: "Data produk atau jumlah tidak valid" }, { status: 400 });
  }

  const { data: product, error: prodError } = await supabase
    .from("products")
    .select("id, name, stock, is_active")
    .eq("id", productId)
    .single();

  if (prodError || !product) {
    return NextResponse.json({ error: "Produk tidak ditemukan" }, { status: 404 });
  }

  if (!product.is_active || product.stock <= 0) {
    return NextResponse.json({ error: `Stok ${product.name} sedang habis` }, { status: 400 });
  }

  const cartId = await getOrCreateCart(supabase, user.id);

  const { data: existingItem } = await supabase
    .from("cart_items")
    .select("id, quantity")
    .eq("cart_id", cartId)
    .eq("product_id", productId)
    .maybeSingle();

  const newQty = (existingItem?.quantity ?? 0) + quantity;
  if (newQty > product.stock) {
    return NextResponse.json(
      { error: `Jumlah melebihi stok tersedia (${product.stock})` },
      { status: 400 }
    );
  }

  if (existingItem) {
    const { error: updateError } = await supabase
      .from("cart_items")
      .update({
        quantity: newQty,
        ...(customization ? { customization } : {}),
      })
      .eq("id", existingItem.id);

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 500 });
    }
  } else {
    const { error: insertError } = await supabase.from("cart_items").insert({
      cart_id: cartId,
      product_id: productId,
      quantity: newQty,
      customization,
    });

    if (insertError) {
      return NextResponse.json({ error: insertError.message }, { status: 500 });
    }
  }

  return NextResponse.json({ success: true, quantity: newQty });
}

export async function PATCH(req: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase belum dikonfigurasi" }, { status: 503 });
  }

  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: "Server error" }, { status: 500 });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const itemId = typeof body?.itemId === "string" ? body.itemId : "";
  const quantity = Number(body?.quantity);

  if (!itemId || !Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
    return NextResponse.json({ error: "Kuantitas tidak valid" }, { status: 400 });
  }

  const { data: item } = await supabase
    .from("cart_items")
    .select("id, product_id, cart_id, product:products(name, stock, is_active)")
    .eq("id", itemId)
    .single();

  if (!item) {
    return NextResponse.json({ error: "Item keranjang tidak ditemukan" }, { status: 404 });
  }

  const prod = item.product as unknown as { name: string; stock: number; is_active: boolean } | null;
  if (!prod || !prod.is_active || quantity > prod.stock) {
    return NextResponse.json(
      { error: `Stok ${prod?.name ?? "produk"} tersisa ${prod?.stock ?? 0}` },
      { status: 400 }
    );
  }

  const { error } = await supabase
    .from("cart_items")
    .update({ quantity })
    .eq("id", itemId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}

export async function DELETE(req: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase belum dikonfigurasi" }, { status: 503 });
  }

  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: "Server error" }, { status: 500 });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const itemId = searchParams.get("itemId");

  if (!itemId) {
    return NextResponse.json({ error: "itemId wajib diisi" }, { status: 400 });
  }

  const { error } = await supabase.from("cart_items").delete().eq("id", itemId);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
