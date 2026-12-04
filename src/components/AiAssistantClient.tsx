"use client";

import { useEffect, useRef, useState } from "react";
import {
  Bot,
  Send,
  Trash2,
  PlusCircle,
  Loader2,
  Sparkles,
  User,
  MessageSquare,
} from "lucide-react";
import type { AiConversation, AiMessage } from "@/types/database";
import { cn } from "@/lib/utils";
import { useToast } from "./ToastProvider";

interface AiAssistantClientProps {
  isAuthenticated: boolean;
  initialConversations: AiConversation[];
}

const QUICK_SUGGESTIONS = [
  "Rekomendasikan pairing dessert dan coffee terbaik untuk sore ini",
  "Saya punya budget Rp 25.000, menu apa yang paling pas?",
  "Apa perbedaan Silky Pudding Caramel dan Bundling Package?",
  "Bagaimana cara memesan dan membayar dengan QRIS?",
];

function renderInlineFormatting(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*\n]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-bold text-brand-coffee">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return (
        <em key={idx} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function FormattedAssistantMessage({ content }: { content: string }) {
  const lines = content.split("\n");
  return (
    <div className="space-y-1.5">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={i} className="h-1" />;
        }
        if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
          return (
            <div key={i} className="flex items-start gap-2 pl-1">
              <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-brand-caramel shrink-0" />
              <span className="flex-1">{renderInlineFormatting(trimmed.slice(2))}</span>
            </div>
          );
        }
        return <p key={i}>{renderInlineFormatting(line)}</p>;
      })}
    </div>
  );
}

export function AiAssistantClient({
  isAuthenticated,
  initialConversations,
}: AiAssistantClientProps) {
  const toast = useToast();
  const toastError = toast.error;
  const [conversations, setConversations] =
    useState<AiConversation[]>(initialConversations);
  const [activeConvId, setActiveConvId] = useState<string | null>(
    initialConversations[0]?.id ?? null
  );
  const [messages, setMessages] = useState<AiMessage[]>([]);
  const [input, setInput] = useState("");
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);
  const msgCounterRef = useRef(0);
  const skipNextLoadRef = useRef<string | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  useEffect(() => {
    if (!isAuthenticated || !activeConvId) {
      return;
    }
    if (skipNextLoadRef.current === activeConvId) {
      skipNextLoadRef.current = null;
      return;
    }

    let cancelled = false;
    async function loadHistory() {
      setLoadingMessages(true);
      try {
        const res = await fetch(
          `/api/ai-assistant?conversationId=${encodeURIComponent(activeConvId!)}`
        );
        const data = await res.json().catch(() => null);
        if (!res.ok) {
          throw new Error(data?.error || "Gagal memuat riwayat percakapan.");
        }
        if (!cancelled) {
          setMessages(Array.isArray(data?.messages) ? data.messages : []);
        }
      } catch (error) {
        if (!cancelled) {
          const message =
            error instanceof Error
              ? error.message
              : "Tidak dapat memuat riwayat percakapan.";
          setErrorMsg(message);
          toastError("Riwayat Percakapan", message);
        }
      } finally {
        if (!cancelled) setLoadingMessages(false);
      }
    }
    loadHistory();
    return () => {
      cancelled = true;
    };
  }, [activeConvId, isAuthenticated, toastError]);

  async function sendMessage(textToSend?: string) {
    const content = (textToSend ?? input).trim();
    if (!content || sending) return;

    setErrorMsg(null);
    msgCounterRef.current += 1;
    const tempUserMsg: AiMessage = {
      id: `temp-${msgCounterRef.current}`,
      conversation_id: activeConvId ?? "guest",
      role: "user",
      content,
      created_at: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, tempUserMsg]);
    if (!textToSend) setInput("");
    setSending(true);

    try {
      const res = await fetch("/api/ai-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: content,
          conversationId: activeConvId,
        }),
      });
      const data = await res.json().catch(() => null);

      if (!res.ok) {
        throw new Error(data?.error || "Gagal mendapatkan respons AI");
      }

      msgCounterRef.current += 1;
      const assistantMsg: AiMessage = {
        id: `ai-${msgCounterRef.current}`,
        conversation_id: data.conversationId ?? "guest",
        role: "assistant",
        content: data.reply,
        created_at: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, assistantMsg]);

      if (isAuthenticated && data.conversationId && data.conversationId !== activeConvId) {
        skipNextLoadRef.current = data.conversationId;
        setActiveConvId(data.conversationId);
        const listRes = await fetch("/api/ai-assistant");
        if (listRes.ok) {
          const listData = await listRes.json();
          setConversations(listData.conversations ?? []);
        }
      }
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Tidak dapat terhubung ke layanan AI.";
      setMessages((prev) => prev.filter((msg) => msg.id !== tempUserMsg.id));
      if (!textToSend) setInput(content);
      setErrorMsg(message);
      toast.error("AI Assistant", message);
    } finally {
      setSending(false);
    }
  }

  async function deleteConversation(id: string) {
    if (!isAuthenticated) {
      setMessages([]);
      return;
    }
    const res = await fetch(
      `/api/ai-assistant?conversationId=${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );
    if (!res.ok) {
      toast.error("Gagal menghapus percakapan");
      return;
    }
    const remaining = conversations.filter((c) => c.id !== id);
    setConversations(remaining);
    if (activeConvId === id) {
      setActiveConvId(remaining[0]?.id ?? null);
      setMessages([]);
    }
    toast.info("Percakapan dihapus");
  }

  function startNewConversation() {
    setActiveConvId(null);
    setMessages([]);
    setErrorMsg(null);
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
      {/* History Sidebar */}
      <div className="lg:col-span-4 bg-white rounded-3xl p-5 border border-brand-latte/70 shadow-soft flex flex-col justify-between gap-4">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-brand-coffee text-brand-amber flex items-center justify-center">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <h1 className="font-serif text-lg font-bold text-brand-coffee leading-none">
                  AI Taste Architect
                </h1>
                <p className="text-[11px] text-brand-coffeeMuted mt-0.5">
                  Asisten Menu &amp; Pairing SILKY &amp; SIP
                </p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={startNewConversation}
            className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-brand-ivory border border-brand-latte px-4 py-2.5 text-xs font-bold text-brand-coffee hover:border-brand-caramel transition-colors cursor-pointer"
          >
            <PlusCircle className="w-4 h-4 text-brand-caramel" />
            <span>Percakapan Baru</span>
          </button>

          <div className="space-y-1.5 max-h-[340px] overflow-y-auto pr-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-brand-coffeeMuted px-1">
              Riwayat Percakapan
            </p>
            {!isAuthenticated ? (
              <p className="text-xs text-brand-coffeeMuted px-2 py-3 rounded-2xl bg-brand-cream/70">
                Masuk ke akun Anda untuk menyimpan riwayat percakapan secara permanen.
              </p>
            ) : conversations.length === 0 ? (
              <p className="text-xs text-brand-coffeeMuted px-2 py-3 rounded-2xl bg-brand-cream/70">
                Belum ada riwayat percakapan tersimpan.
              </p>
            ) : (
              conversations.map((conv) => (
                <div
                  key={conv.id}
                  className={cn(
                    "flex items-center justify-between gap-2 px-3 py-2.5 rounded-2xl border text-xs transition-all",
                    activeConvId === conv.id
                      ? "bg-brand-coffee text-white border-brand-coffee"
                      : "bg-brand-cream/50 text-brand-coffee border-brand-latte/60 hover:border-brand-caramel"
                  )}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setMessages([]);
                      setErrorMsg(null);
                      setActiveConvId(conv.id);
                    }}
                    className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5 shrink-0 text-brand-caramel" />
                    <span className="truncate font-semibold">{conv.title}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteConversation(conv.id)}
                    aria-label="Hapus percakapan"
                    className="p-1 rounded-lg hover:bg-rose-500/20 text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl bg-brand-ivory/80 border border-brand-latte/60 p-3.5 text-[11px] text-brand-coffeeMuted leading-relaxed">
          <strong className="text-brand-coffee">Konteks Katalog Real-Time:</strong> AI membaca daftar produk, harga, dan stok terbaru langsung dari database toko.
        </div>
      </div>

      {/* Chat Workspace */}
      <div className="lg:col-span-8 bg-white rounded-3xl border border-brand-latte/70 shadow-soft flex flex-col min-h-[560px] max-h-[75vh]">
        {/* Chat Header */}
        <div className="px-6 py-4 border-b border-brand-latte/50 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            <span className="text-xs font-bold text-brand-coffee">
              Taste Architect Online
            </span>
          </div>
          {messages.length > 0 && (
            <button
              type="button"
              onClick={() =>
                activeConvId ? deleteConversation(activeConvId) : setMessages([])
              }
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Hapus Percakapan</span>
            </button>
          )}
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
          {loadingMessages ? (
            <div className="flex items-center justify-center h-40 text-brand-coffeeMuted text-xs gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-brand-caramel" />
              <span>Memuat percakapan...</span>
            </div>
          ) : messages.length === 0 ? (
            <div className="space-y-6 py-6 text-center max-w-lg mx-auto">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-brand-ivory border border-brand-latte flex items-center justify-center text-brand-caramel">
                <Sparkles className="w-7 h-7" />
              </div>
              <div className="space-y-1.5">
                <h2 className="font-serif text-xl font-bold text-brand-coffee">
                  Halo! Saya AI Taste Architect
                </h2>
                <p className="text-xs text-brand-coffeeMuted leading-relaxed">
                  Ceritakan preferensi rasa manis/kopi atau budget Anda, dan saya akan pilihkan dessert &amp; coffee terbaik dari katalog SILKY &amp; SIP.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left">
                {QUICK_SUGGESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => sendMessage(q)}
                    className="rounded-2xl border border-brand-latte bg-brand-cream/60 hover:border-brand-caramel p-3 text-xs font-medium text-brand-coffee transition-colors cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => {
              const isUser = msg.role === "user";
              return (
                <div
                  key={msg.id}
                  className={cn(
                    "flex items-start gap-3",
                    isUser ? "flex-row-reverse" : "flex-row"
                  )}
                >
                  <div
                    className={cn(
                      "w-8 h-8 rounded-xl flex items-center justify-center shrink-0",
                      isUser
                        ? "bg-brand-caramel text-white"
                        : "bg-brand-coffee text-brand-amber"
                    )}
                  >
                    {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                  </div>
                  <div
                    className={cn(
                      "max-w-[82%] rounded-2xl px-4 py-3 text-xs sm:text-sm leading-relaxed",
                      isUser
                        ? "bg-brand-coffee text-white rounded-tr-sm whitespace-pre-wrap"
                        : "bg-brand-ivory text-brand-coffee border border-brand-latte/60 rounded-tl-sm"
                    )}
                  >
                    {isUser ? msg.content : <FormattedAssistantMessage content={msg.content} />}
                  </div>
                </div>
              );
            })
          )}

          {sending && (
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-xl bg-brand-coffee text-brand-amber flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4" />
              </div>
              <div className="rounded-2xl rounded-tl-sm bg-brand-ivory border border-brand-latte/60 px-4 py-3 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-brand-caramel animate-bounce" />
                <span className="w-2 h-2 rounded-full bg-brand-caramel animate-bounce [animation-delay:0.15s]" />
                <span className="w-2 h-2 rounded-full bg-brand-caramel animate-bounce [animation-delay:0.3s]" />
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="rounded-2xl bg-rose-50 border border-rose-200 p-3.5 text-xs text-rose-800">
              {errorMsg}
            </div>
          )}
          <div ref={endRef} />
        </div>

        {/* Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="p-4 border-t border-brand-latte/50 flex items-center gap-2.5"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Tanyakan rekomendasi menu, rasa, budget, atau cara pemesanan..."
            disabled={sending}
            className="flex-1 rounded-full border border-brand-latte bg-brand-cream/60 px-5 py-3 text-sm text-brand-coffee focus:outline-none focus:border-brand-caramel disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            aria-label="Kirim pesan"
            className="w-11 h-11 rounded-full bg-brand-coffee text-white flex items-center justify-center hover:bg-brand-coffeeLight transition-colors cursor-pointer disabled:opacity-50 shrink-0"
          >
            {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </button>
        </form>
      </div>
    </div>
  );
}
