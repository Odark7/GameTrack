"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { formatRelative } from "@/lib/utils";
import { Send } from "lucide-react";

type Msg = {
  id: string;
  content: string;
  created_at: string;
  user_id: string;
  profile?: { username: string | null; display_name: string | null; avatar_url: string | null } | null;
};

export function ChatRoom({ conversationId, currentUserId, initialMessages }: { conversationId: string; currentUserId: string; initialMessages: Msg[] }) {
  const [messages, setMessages] = useState<Msg[]>(initialMessages);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages.length]);

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`chat-${conversationId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${conversationId}` }, async (payload) => {
        const m = payload.new as any;
        // fetch profile for new message
        const { data: profile } = await supabase.from("profiles").select("username,display_name,avatar_url").eq("id", m.user_id).maybeSingle();
        setMessages((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, { id: m.id, content: m.content, created_at: m.created_at, user_id: m.user_id, profile: profile ?? null }]));
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [conversationId]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const content = text.trim();
    if (!content) return;
    setSending(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.from("messages").insert({ conversation_id: conversationId, user_id: currentUserId, content }).select("id,content,created_at,user_id").single();
      if (error) throw error;
      setText("");
      // optimistic append (realtime will dedupe)
      const { data: profile } = await supabase.from("profiles").select("username,display_name,avatar_url").eq("id", currentUserId).maybeSingle();
      setMessages((prev) => (prev.some((x) => x.id === data.id) ? prev : [...prev, { ...(data as any), profile: profile ?? null }]));
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="card overflow-hidden max-w-4xl">
      <div className="h-[55vh] min-h-[360px] overflow-y-auto p-4 space-y-4 bg-[#0b0c10]">
        {messages.length === 0 ? (
          <p className="text-sm text-muted text-center py-10">Nenhuma mensagem ainda. Diga oi!</p>
        ) : messages.map((m) => {
          const mine = m.user_id === currentUserId;
          return (
            <div key={m.id} className={`flex gap-3 ${mine ? "flex-row-reverse" : ""}`}>
              <Avatar src={m.profile?.avatar_url} name={m.profile?.display_name || m.profile?.username} size={34} />
              <div className={`max-w-[75%] ${mine ? "items-end" : ""}`}>
                <div className={`flex items-center gap-2 mb-1 ${mine ? "justify-end" : ""}`}>
                  <span className="text-xs font-semibold text-[#d7dbe0]">{m.profile?.display_name || m.profile?.username || "Jogador"}</span>
                  <span className="text-[11px] text-muted-foreground">{formatRelative(m.created_at)}</span>
                </div>
                <div className={`px-3 py-2 text-sm whitespace-pre-wrap leading-relaxed border ${mine ? "bg-primary/10 border-primary/25 text-foreground" : "bg-[#15171c] border-border text-[#d8dbe2]"}`}>
                  {m.content}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>
      <form onSubmit={send} className="border-t border-border p-3 flex gap-3 bg-[#101115]">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Escreva uma mensagem..."
          maxLength={2000}
          className="flex-1 h-11 border border-border bg-[#121318] px-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
        />
        <Button type="submit" loading={sending} disabled={!text.trim()} aria-label="Enviar">
          <Send size={16} />
        </Button>
      </form>
    </div>
  );
}
