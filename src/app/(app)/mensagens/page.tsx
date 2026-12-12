import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";
import { Avatar } from "@/components/ui/avatar";
import { formatRelative } from "@/lib/utils";
import { MessageCircle } from "lucide-react";
import { NewDmForm } from "./new-dm-form";

export const metadata: Metadata = { title: "Mensagens" };

export default async function MensagensPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const supabase = await createClient();

  const { data: memberships } = await supabase
    .from("conversation_members")
    .select("conversation_id, conversation:conversations(id,type,created_at)")
    .eq("user_id", user.id);

  const directIds = ((memberships ?? []) as any[])
    .map((m) => m.conversation)
    .filter((c) => c?.type === "direct")
    .map((c) => c.id as string);

  let conversations: any[] = [];
  if (directIds.length > 0) {
    const { data: members } = await supabase
      .from("conversation_members")
      .select("conversation_id,user_id,profile:profiles(username,display_name,avatar_url)")
      .in("conversation_id", directIds);
    const { data: lastMsgs } = await supabase
      .from("messages")
      .select("conversation_id,content,created_at")
      .in("conversation_id", directIds)
      .order("created_at", { ascending: false });

    const membersByConv: Record<string, any[]> = {};
    for (const m of (members ?? []) as any[]) {
      membersByConv[m.conversation_id] = membersByConv[m.conversation_id] || [];
      membersByConv[m.conversation_id].push(m);
    }
    const lastByConv: Record<string, any> = {};
    for (const m of (lastMsgs ?? []) as any[]) {
      if (!lastByConv[m.conversation_id]) lastByConv[m.conversation_id] = m;
    }
    conversations = directIds.map((id) => {
      const ms = membersByConv[id] || [];
      const other = ms.find((m) => m.user_id !== user.id)?.profile ?? null;
      return { id, other, last: lastByConv[id] ?? null };
    }).sort((a, b) => {
      const ta = a.last?.created_at ? new Date(a.last.created_at).getTime() : 0;
      const tb = b.last?.created_at ? new Date(b.last.created_at).getTime() : 0;
      return tb - ta;
    });
  }

  // friends for new DM
  const { data: friendships } = await supabase.from("friendships").select("user_a,user_b").or(`user_a.eq.${user.id},user_b.eq.${user.id}`);
  const friendIds = (friendships ?? []).map((f: any) => (f.user_a === user.id ? f.user_b : f.user_a));
  let friends: any[] = [];
  if (friendIds.length > 0) {
    const { data } = await supabase.from("profiles").select("id,username,display_name,avatar_url").in("id", friendIds);
    friends = data ?? [];
  }

  return (
    <div className="space-y-8">
      <div>
        <p className="text-[11px] font-bold tracking-[0.22em] uppercase text-primary mb-2">GameTrack</p>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight display-title">MENSAGENS</h1>
        <p className="mt-3 text-muted max-w-2xl">Converse com seus amigos em mensagens privadas.</p>
      </div>

      <NewDmForm friends={friends} />

      <section className="card overflow-hidden max-w-3xl">
        <div className="px-5 py-4 border-b border-border">
          <h2 className="font-bold display-title text-lg">Conversas</h2>
        </div>
        {conversations.length === 0 ? (
          <div className="p-10 text-center text-muted">
            <MessageCircle size={28} className="mx-auto mb-3 opacity-50" />
            <p className="text-sm">Nenhuma conversa ainda. Inicie uma DM com um amigo acima.</p>
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {conversations.map((c) => (
              <li key={c.id}>
                <Link href={`/mensagens/${c.id}`} className="flex items-center gap-4 p-4 hover:bg-surface-hover/40 transition-colors">
                  <Avatar src={c.other?.avatar_url} name={c.other?.display_name || c.other?.username} size={44} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-3">
                      <p className="font-semibold truncate">{c.other?.display_name || c.other?.username || "Conversa"}</p>
                      <span className="text-[11px] text-muted-foreground shrink-0">{c.last?.created_at ? formatRelative(c.last.created_at) : ""}</span>
                    </div>
                    <p className="text-sm text-muted truncate">{c.last?.content || "Sem mensagens ainda"}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
