import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";
import { formatDate } from "@/lib/utils";
import { ListChecks, Globe, Lock } from "lucide-react";
import { CreateListForm } from "./create-list-form";

export const metadata: Metadata = { title: "Listas" };

export default async function ListasPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const supabase = await createClient();

  const { data: lists } = await supabase
    .from("custom_lists")
    .select("id,title,description,is_public,created_at,updated_at")
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false });

  const ids = (lists ?? []).map((l: any) => l.id);
  const counts: Record<string, number> = {};
  if (ids.length > 0) {
    const { data: items } = await supabase.from("custom_list_games").select("list_id").in("list_id", ids);
    for (const it of (items ?? []) as any[]) counts[it.list_id] = (counts[it.list_id] ?? 0) + 1;
  }

  return (
    <div className="space-y-8">
      <div>
        <p className="text-[11px] font-bold tracking-[0.22em] uppercase text-primary mb-2">GameTrack</p>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight display-title">LISTAS</h1>
        <p className="mt-3 text-muted max-w-2xl">Crie listas personalizadas de jogos (favoritos, backlog temático, etc.).</p>
      </div>

      <CreateListForm />

      <section className="space-y-4">
        <h2 className="font-bold display-title text-xl">Minhas listas</h2>
        {(lists ?? []).length === 0 ? (
          <div className="card p-10 text-center max-w-2xl">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center border border-primary/20 bg-primary/8 text-primary">
              <ListChecks size={24} />
            </div>
            <h3 className="font-bold display-title text-xl">Nenhuma lista ainda</h3>
            <p className="mt-2 text-sm text-muted">Crie sua primeira lista acima.</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {(lists ?? []).map((l: any) => (
              <div key={l.id} className="card p-5">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-semibold text-foreground line-clamp-2">{l.title}</h3>
                  <span className="shrink-0 text-muted-foreground" title={l.is_public ? "Pública" : "Privada"}>
                    {l.is_public ? <Globe size={15} /> : <Lock size={15} />}
                  </span>
                </div>
                {l.description && <p className="mt-2 text-sm text-muted line-clamp-3">{l.description}</p>}
                <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
                  <span>{counts[l.id] ?? 0} jogo(s)</span>
                  <span>{formatDate(l.updated_at || l.created_at)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
