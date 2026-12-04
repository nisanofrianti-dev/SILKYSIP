import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export async function GET(req: Request) {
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
  const path = searchParams.get("path");
  if (!path) {
    return NextResponse.json({ error: "path wajib diisi" }, { status: 400 });
  }

  // Verify user is admin or owns the path prefix (<user_id>/...)
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  const isAdmin = profile?.role === "admin";
  if (!isAdmin && !path.startsWith(`${user.id}/`)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  // If already a full http URL, return directly
  if (path.startsWith("http://") || path.startsWith("https://")) {
    return NextResponse.json({ url: path });
  }

  const adminClient = createAdminClient();
  const storageClient = adminClient ?? supabase;

  const { data, error } = await storageClient.storage
    .from("payment-proofs")
    .createSignedUrl(path, 3600);

  if (error || !data?.signedUrl) {
    return NextResponse.json(
      { error: error?.message || "Gagal membuat URL bukti pembayaran" },
      { status: 500 }
    );
  }

  return NextResponse.json({ url: data.signedUrl });
}
