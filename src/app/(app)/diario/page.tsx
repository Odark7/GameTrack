import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";
import { formatDate } from "@/lib/utils";
import { BookOpen, Clock, Gamepad2 } from "lucide-react";
import { DiaryForm } from "./diary-form";

export const metadata: Metadata = { title: "Diário" };

export default async function DiarioPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const supabase = await createClient();

  const [{ data: logs }, { data: myGames }] = await Promise.all([
    supabase
      .from("gameplay_logs")
      .select("id,played_at,hours,minutes,note,platform,game:games(id,name,cover_url)")
      .eq("user_id", user.id)
      .order("played_at", { ascending: false })
      .limit(50),
    supabase
      .from("user_games")
      .select("game_id,game:games(id,name)")
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false }),
  ]);

  const games = ((myGames ?? []) as any[]).map((g) => g.game).filter(Boolean);

  return (
    <div className="space-y-8">
      <div>
        <p className="text-[11px] font-bold tracking-[0.22em] uppercase text-primary mb-2">GameTrack</p>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight display-title">DIÁRIO</h1>
        <p className="mt-3 text-muted max-w-2xl">Registre suas sessões de gameplay e acompanhe seu histórico.</p>
      </div>

      <DiaryForm games={games} />

      <section className="space-y-4">
        <h2 className="font-bold display-title text-xl">Sessões recentes</h2>
        {(logs ?? []).length === 0 ? (
          <div className="card p-10 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center border border-primary/20 bg-primary/8 text-primary">
              <BookOpen size={24} />
            </div>
            <h3 className="font-bold display-title text-xl">Nenhuma sessão registrada</h3>
            <p className="mt-2 text-sm text-muted">Use o formulário acima para registrar sua primeira sessão.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {(logs ?? []).map((log: any) => (
              <div key={log.id} className="card p-4 flex gap-4 items-start">
                <div className="h-16 w-12 bg-[#1a1c22] border border-border overflow-hidden shrink-0">
                  {log.game?.cover_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={log.game.cover_url} alt={log.game?.name} className="h-full w-full object-cover" />
                  ) : <div className="h-full w-full flex items-center justify-center text-muted-foreground"><Gamepad2 size={16} /></div>}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <p className="font-semibold text-foreground">{log.game?.name || "Jogo"}</p>
                    <span className="text-xs text-muted-foreground">{formatDate(log.played_at)}</span>
                  </div>
                  <div className="mt-1 flex flex-wrap gap-3 text-xs text-muted">
                    {(log.hours || log.minutes) ? <span className="inline-flex items-center gap-1"><Clock size={12} /> {log.hours ? `${log.hours}h` : ""}{log.minutes ? ` ${log.minutes}min` : ""}</span> : null}
                    {log.platform && <span>{log.platform}</span>}
                  </div>
                  {log.note && <p className="mt-2 text-sm text-[#cfd3da]">{log.note}</p>}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
