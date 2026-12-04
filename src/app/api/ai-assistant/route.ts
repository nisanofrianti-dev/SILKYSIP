import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getActiveProductsWithRatings, getStoreSettings } from "@/lib/data";
import { formatRupiah, sanitizeText } from "@/lib/utils";

export async function GET(req: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ conversations: [], messages: [] });
  }

  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ conversations: [], messages: [] });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ conversations: [], messages: [] });
  }

  const { searchParams } = new URL(req.url);
  const conversationId = searchParams.get("conversationId");

  const { data: conversations } = await supabase
    .from("ai_conversations")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  let messages: unknown[] = [];
  if (conversationId) {
    const { data: msgs } = await supabase
      .from("ai_messages")
      .select("*")
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: true });
    messages = msgs ?? [];
  }

  return NextResponse.json({
    conversations: conversations ?? [],
    messages,
  });
}

export async function POST(req: Request) {
  const geminiApiKey = process.env.GEMINI_API_KEY?.trim();
  const aiApiUrl =
    process.env.AI_API_URL?.trim() ||
    "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";
  const aiModel = process.env.AI_MODEL?.trim() || "gemini-3.5-flash-lite";
  const modelCandidates = Array.from(
    new Set([
      aiModel,
      "gemini-3.5-flash-lite",
      "gemini-flash-lite-latest",
      "gemini-3.8-flash",
      "gemini-3.5-flash",
    ])
  );

  if (!geminiApiKey) {
    return NextResponse.json(
      {
        error:
          "Gemini belum dikonfigurasi. Isi GEMINI_API_KEY di environment server (.env.local atau Vercel).",
      },
      { status: 503 }
    );
  }

  const body = await req.json().catch(() => null);
  const userMessage = sanitizeText(String(body?.message ?? ""), 1000);
  const conversationIdInput =
    typeof body?.conversationId === "string" ? body.conversationId : null;

  if (!userMessage) {
    return NextResponse.json({ error: "Pesan tidak boleh kosong" }, { status: 400 });
  }

  const [products, settings] = await Promise.all([
    getActiveProductsWithRatings(),
    getStoreSettings(),
  ]);

  const catalogContext = products
    .map(
      (p) =>
        `- ${p.name} (${p.category?.name ?? "Menu"}): ${formatRupiah(p.price)}, stok: ${
          p.stock > 0 ? `${p.stock} tersedia` : "HABIS"
        }. Deskripsi: ${p.description}`
    )
    .join("\n");

  const systemPrompt = `Anda adalah "AI Taste Architect", asisten cerdas resmi dari toko dessert & coffee artisanal "${settings.store_name}".
Gaya bicara: hangat, elegan, ramah, dan membantu dalam bahasa Indonesia yang natural.

Data Katalog Produk Terkini (Gunakan HANYA data produk, harga, dan stok berikut):
${catalogContext}

Informasi Toko & Pemesanan:
- Ongkos kirim default: ${formatRupiah(settings.shipping_cost)} (Gratis ongkir minimal belanja Rp 35.000).
- Promo aktif: ${settings.promo_text}
- Metode pembayaran: QRIS resmi toko (pembeli mengunggah bukti pembayaran lalu diverifikasi oleh admin).
- Alur pemesanan: Pilih menu ke Keranjang -> Isi data pengiriman di Checkout -> Scan QRIS & Upload bukti bayar -> Admin verifikasi -> Pesanan diproses & dikirim.

Tugas Anda:
1. Merekomendasikan dessert, coffee, dan paket bundling sesuai preferensi rasa atau budget pelanggan.
2. Menjelaskan komposisi/deskripsi menu dan harga secara akurat sesuai katalog di atas.
3. Membantu pelanggan memahami proses pemesanan dan pembayaran QRIS.
4. Jangan mengarang produk, harga, atau promo yang tidak ada pada konteks di atas.`;

  const supabase = isSupabaseConfigured() ? await createClient() : null;
  const authResult = supabase ? await supabase.auth.getUser() : { data: { user: null } };
  const user = authResult.data.user;

  let activeConversationId = conversationIdInput;
  let historyMessages: { role: "user" | "assistant"; content: string }[] = [];

  if (supabase && user) {
    if (!activeConversationId) {
      const title = userMessage.slice(0, 48) || "Konsultasi Rasa";
      const { data: createdConv } = await supabase
        .from("ai_conversations")
        .insert({ user_id: user.id, title })
        .select("id")
        .single();
      activeConversationId = createdConv?.id ?? null;
    } else {
      const { data: prevMsgs } = await supabase
        .from("ai_messages")
        .select("role, content")
        .eq("conversation_id", activeConversationId)
        .order("created_at", { ascending: true })
        .limit(12);

      historyMessages = (prevMsgs ?? [])
        .filter((m) => m.role === "user" || m.role === "assistant")
        .map((m) => ({ role: m.role as "user" | "assistant", content: m.content }));
    }

    if (activeConversationId) {
      await supabase.from("ai_messages").insert({
        conversation_id: activeConversationId,
        role: "user",
        content: userMessage,
      });
    }
  }

  try {
    let lastStatus = 502;
    let lastErrorText = "";
    let reply = "";
    let usedModel = aiModel;

    for (const candidateModel of modelCandidates) {
      try {
        const aiResponse = await fetch(aiApiUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${geminiApiKey}`,
          },
          body: JSON.stringify({
            model: candidateModel,
            temperature: 0.7,
            max_tokens: 650,
            messages: [
              { role: "system", content: systemPrompt },
              ...historyMessages,
              { role: "user", content: userMessage },
            ],
          }),
          signal: AbortSignal.timeout(12000),
        });

        if (!aiResponse.ok) {
          lastStatus = aiResponse.status;
          lastErrorText = await aiResponse.text().catch(() => "");
          // Retry next fallback model on auth-unrelated transient/model availability errors
          if ([404, 429, 500, 502, 503, 504].includes(aiResponse.status)) {
            continue;
          }
          break;
        }

        const aiData = await aiResponse.json();
        const candidateReply =
          aiData?.choices?.[0]?.message?.content?.trim() ||
          aiData?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ||
          "";

        if (candidateReply) {
          reply = candidateReply;
          usedModel = candidateModel;
          break;
        }
      } catch (attemptErr) {
        lastStatus = 504;
        lastErrorText =
          attemptErr instanceof Error ? attemptErr.message : "Timeout";
        continue;
      }
    }

    if (!reply) {
      const error =
        lastStatus === 429
          ? "Kuota atau batas permintaan Gemini tercapai. Periksa penggunaan dan kuota API key di Google AI Studio."
          : lastStatus === 401 || lastStatus === 403
            ? "Gemini menolak API key. Pastikan GEMINI_API_KEY valid dan aktif."
            : lastStatus === 503 || lastStatus === 504
              ? "Server Gemini sedang sibuk atau lambat merespons. Silakan coba beberapa saat lagi."
              : `Gemini API menolak permintaan (${lastStatus}).${lastErrorText ? "" : " Periksa model dan URL Gemini."}`;
      return NextResponse.json({ error }, { status: 502 });
    }

    if (supabase && user && activeConversationId) {
      await supabase.from("ai_messages").insert({
        conversation_id: activeConversationId,
        role: "assistant",
        content: reply,
      });
    }

    return NextResponse.json({
      conversationId: activeConversationId,
      reply,
      model: usedModel,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? `Kesalahan koneksi AI: ${err.message}`
            : "Gagal memproses permintaan AI",
      },
      { status: 500 }
    );
  }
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
  const conversationId = searchParams.get("conversationId");

  if (!conversationId) {
    return NextResponse.json({ error: "conversationId wajib diisi" }, { status: 400 });
  }

  const { error } = await supabase
    .from("ai_conversations")
    .delete()
    .eq("id", conversationId)
    .eq("user_id", user.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
