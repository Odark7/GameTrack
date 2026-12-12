import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { UserPlus, Check, X, Users, Search, UserMinus } from "lucide-react";
import { sendFriendRequest, acceptFriendRequest, declineFriendRequest, removeFriend } from "./actions";

export const metadata: Metadata = { title: "Amigos" };

type ProfileRow = { id: string; username: string | null; display_name: string | null; avatar_url: string | null; bio: string | null };

export default async function AmigosPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const sp = await searchParams;
  const q = (sp.q || "").trim();
  const supabase = await createClient();

  const [{ data: friendships }, { data: incoming }, { data: outgoing }] = await Promise.all([
    supabase.from("friendships").select("id,user_a,user_b").or(`user_a.eq.${user.id},user_b.eq.${user.id}`),
    supabase.from("friend_requests").select("id,sender_id,created_at").eq("receiver_id", user.id).eq("status", "pending").order("created_at", { ascending: false }),
    supabase.from("friend_requests").select("id,receiver_id,status").eq("sender_id", user.id).eq("status", "pending"),
  ]);

  const friendIds = (friendships ?? []).map((f: any) => (f.user_a === user.id ? f.user_b : f.user_a));
  const incomingIds = (incoming ?? []).map((r: any) => r.sender_id);
  const outgoingIds = new Set((outgoing ?? []).map((r: any) => r.receiver_id));
  const profileIds = Array.from(new Set([...friendIds, ...incomingIds]));

  let profiles: ProfileRow[] = [];
  if (profileIds.length > 0) {
    const { data } = await supabase.from("profiles").select("id,username,display_name,avatar_url,bio").in("id", profileIds);
    profiles = (data ?? []) as ProfileRow[];
  }
  const profileMap = new Map(profiles.map((p) => [p.id, p]));

  let searchResults: ProfileRow[] = [];
  if (q.length >= 2) {
    const { data } = await supabase
      .from("profiles")
      .select("id,username,display_name,avatar_url,bio")
      .or(`username.ilike.%${q}%,display_name.ilike.%${q}%`)
      .neq("id", user.id)
      .limit(12);
    searchResults = (data ?? []) as ProfileRow[];
  }

  const friendSet = new Set(friendIds);

  return (
    <div className="space-y-8">
      <div>
        <p className="text-[11px] font-bold tracking-[0.22em] uppercase text-primary mb-2">GameTrack</p>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight display-title">AMIGOS</h1>
        <p className="mt-3 text-muted max-w-2xl">Conecte-se com outros jogadores, envie solicitações e acompanhe sua rede.</p>
      </div>

      <div className="card p-5">
        <form className="flex gap-3" action="/amigos">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input name="q" defaultValue={q} placeholder="Buscar jogadores por nome ou @username..." className="pl-9" />
          </div>
          <Button type="submit" variant="secondary">Buscar</Button>
        </form>
        {q.length >= 2 && (
          <div className="mt-5 space-y-3">
            <p className="text-xs font-bold tracking-[0.14em] uppercase text-muted-foreground">Resultados</p>
            {searchResults.length === 0 ? <p className="text-sm text-muted">Nenhum jogador encontrado.</p> : (
              <div className="grid gap-3 sm:grid-cols-2">
                {searchResults.map((p) => {
                  const isFriend = friendSet.has(p.id);
                  const pending = outgoingIds.has(p.id);
                  return (
                    <div key={p.id} className="flex items-center gap-3 border border-border bg-[#0f1014] p-3">
                      <Avatar src={p.avatar_url} name={p.display_name || p.username} size={42} />
                      <div className="min-w-0 flex-1">
                        <Link href={p.username ? `/perfil/${p.username}` : "#"} className="font-semibold text-sm hover:text-primary truncate block">{p.display_name || p.username || "Jogador"}</Link>
                        <p className="text-xs text-muted-foreground truncate">@{p.username || "sem-username"}</p>
                      </div>
                      {isFriend ? (
                        <span className="text-xs text-primary font-semibold">Amigo</span>
                      ) : pending ? (
                        <span className="text-xs text-muted-foreground">Pendente</span>
                      ) : (
                        <form action={async () => { "use server"; await sendFriendRequest(p.id); }}>
                          <Button type="submit" size="sm" variant="secondary"><UserPlus size={14} /> Adicionar</Button>
                        </form>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold display-title text-lg">Solicitações recebidas</h2>
            <span className="text-xs text-muted-foreground">{incoming?.length ?? 0}</span>
          </div>
          <div className="space-y-3">
            {(incoming ?? []).length === 0 ? <p className="text-sm text-muted">Nenhuma solicitação pendente.</p> : (incoming ?? []).map((r: any) => {
              const p = profileMap.get(r.sender_id);
              return (
                <div key={r.id} className="flex items-center gap-3 border border-border bg-[#0f1014] p-3">
                  <Avatar src={p?.avatar_url} name={p?.display_name || p?.username} size={40} />
                  <div className="min-w-0 flex-1">
                    <Link href={p?.username ? `/perfil/${p.username}` : "#"} className="font-semibold text-sm hover:text-primary block truncate">{p?.display_name || p?.username || "Jogador"}</Link>
                    <p className="text-xs text-muted-foreground">@{p?.username || "—"}</p>
                  </div>
                  <div className="flex gap-2">
                    <form action={async () => { "use server"; await acceptFriendRequest(r.id, r.sender_id); }}>
                      <Button type="submit" size="icon" aria-label="Aceitar"><Check size={15} /></Button>
                    </form>
                    <form action={async () => { "use server"; await declineFriendRequest(r.id); }}>
                      <Button type="submit" size="icon" variant="ghost" aria-label="Recusar"><X size={15} /></Button>
                    </form>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold display-title text-lg">Seus amigos</h2>
            <span className="text-xs text-muted-foreground">{friendIds.length}</span>
          </div>
          <div className="space-y-3">
            {friendIds.length === 0 ? (
              <div className="py-8 text-center text-muted">
                <Users size={28} className="mx-auto mb-3 opacity-50" />
                <p className="text-sm">Você ainda não tem amigos. Busque jogadores acima.</p>
              </div>
            ) : (friendships ?? []).map((f: any) => {
              const fid = f.user_a === user.id ? f.user_b : f.user_a;
              const p = profileMap.get(fid);
              return (
                <div key={f.id} className="flex items-center gap-3 border border-border bg-[#0f1014] p-3">
                  <Avatar src={p?.avatar_url} name={p?.display_name || p?.username} size={40} />
                  <div className="min-w-0 flex-1">
                    <Link href={p?.username ? `/perfil/${p.username}` : "#"} className="font-semibold text-sm hover:text-primary block truncate">{p?.display_name || p?.username || "Jogador"}</Link>
                    <p className="text-xs text-muted-foreground">@{p?.username || "—"}</p>
                  </div>
                  <form action={async () => { "use server"; await removeFriend(f.id); }}>
                    <Button type="submit" size="icon" variant="ghost" aria-label="Remover amigo"><UserMinus size={15} /></Button>
                  </form>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
