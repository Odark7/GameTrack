import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";
import { ChatRoom } from "../../chat/chat-room";
import { ArrowLeft } from "lucide-react";

export const metadata: Metadata = { title: "Conversa" };

export default async function DMPage({ params }: { params: Promise<{ conversationId: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const { conversationId } = await params;
  const supabase = await createClient();

  const { data: membership } = await supabase
    .from("conversation_members")
    .select("conversation_id")
    .eq("conversation_id", conversationId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!membership) notFound();

  const { data: messages } = await supabase
    .from("messages")
    .select("id,content,created_at,user_id,profile:profiles(username,display_name,avatar_url)")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: false })
    .limit(50);

  const { data: members } = await supabase
    .from("conversation_members")
    .select("user_id,profile:profiles(username,display_name)")
    .eq("conversation_id", conversationId);
  const other = ((members ?? []) as any[]).find((m) => m.user_id !== user.id)?.profile;

  return (
    <div className="space-y-6">
      <div>
        <Link href="/mensagens" className="inline-flex items-center gap-2 text-sm text-muted hover:text-primary mb-3"><ArrowLeft size={15} /> Voltar</Link>
        <p className="text-[11px] font-bold tracking-[0.22em] uppercase text-primary mb-2">Mensagem direta</p>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight display-title">{other?.display_name || other?.username || "Conversa"}</h1>
      </div>
      <ChatRoom conversationId={conversationId} currentUserId={user.id} initialMessages={(((messages ?? []) as any[]).reverse())} />
    </div>
  );
}
