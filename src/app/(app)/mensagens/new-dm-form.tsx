"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";

export function NewDmForm({ friends }: { friends: { id: string; username: string | null; display_name: string | null }[] }) {
  const router = useRouter();
  const [friendId, setFriendId] = useState(friends[0]?.id || "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function start() {
    if (!friendId) return;
    setLoading(true); setError(null);
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Não autenticado.");

      // find existing direct conversation with this friend
      const { data: myConvs } = await supabase.from("conversation_members").select("conversation_id").eq("user_id", user.id);
      const myIds = (myConvs ?? []).map((m: any) => m.conversation_id);
      if (myIds.length > 0) {
        const { data: other } = await supabase
          .from("conversation_members")
          .select("conversation_id, conversation:conversations!inner(id,type)")
          .eq("user_id", friendId)
          .in("conversation_id", myIds);
        const existing = ((other ?? []) as any[]).find((m) => m.conversation?.type === "direct");
        if (existing) { router.push(`/mensagens/${existing.conversation_id}`); return; }
      }

      const { data: conv, error: cErr } = await supabase.from("conversations").insert({ type: "direct", created_by: user.id }).select("id").single();
      if (cErr) throw cErr;
      const { error: mErr } = await supabase.from("conversation_members").insert([
        { conversation_id: conv.id, user_id: user.id },
        { conversation_id: conv.id, user_id: friendId },
      ]);
      if (mErr) throw mErr;
      router.push(`/mensagens/${conv.id}`);
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Erro ao iniciar conversa.");
    } finally { setLoading(false); }
  }

  if (friends.length === 0) {
    return <div className="card p-4 text-sm text-muted max-w-3xl">Adicione amigos para iniciar uma conversa privada.</div>;
  }

  return (
    <div className="card p-4 flex flex-col sm:flex-row gap-3 sm:items-end max-w-3xl">
      <label className="block flex-1 space-y-1.5">
        <span className="block text-sm font-medium text-[#d7dbe0]">Iniciar conversa com</span>
        <select value={friendId} onChange={(e) => setFriendId(e.target.value)} className="h-11 w-full border border-border bg-[#121318] px-3 text-sm text-foreground [clip-path:polygon(10px_0,100%_0,100%_calc(100%-10px),calc(100%-10px)_100%,0_100%,0_10px)]">
          {friends.map((f) => <option key={f.id} value={f.id}>{f.display_name || f.username || f.id}</option>)}
        </select>
      </label>
      <Button onClick={start} loading={loading}>Abrir DM</Button>
      {error && <p className="text-sm text-[#ff8a93] sm:w-full">{error}</p>}
    </div>
  );
}
