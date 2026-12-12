import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";
import { GAME_STATUS, type GameStatus } from "@/lib/constants";
import { BarChart3, Clock, Star, Trophy, Gamepad2, TrendingUp } from "lucide-react";

export const metadata: Metadata = { title: "Estatísticas" };

export default async function EstatisticasPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const supabase = await createClient();

  const { data } = await supabase
    .from("user_games")
    .select("status,rating,hours_played,finished_at,game:games(genres,platforms,name)")
    .eq("user_id", user.id);

  const rows = (data ?? []) as any[];
  const total = rows.length;
  const counts: Record<GameStatus, number> = { playing: 0, completed: 0, dropped: 0, want_to_play: 0 };
  let hours = 0;
  let ratedCount = 0;
  let ratingSum = 0;
  const genreCount: Record<string, number> = {};
  const platformCount: Record<string, number> = {};
  const completedByYear: Record<string, number> = {};

  for (const r of rows) {
    const st = r.status as GameStatus;
    if (counts[st] !== undefined) counts[st]++;
    if (typeof r.hours_played === "number") hours += r.hours_played;
    if (typeof r.rating === "number") { ratedCount++; ratingSum += r.rating; }
    const genres = (r.game?.genres ?? []) as string[];
    for (const g of genres) genreCount[g] = (genreCount[g] ?? 0) + 1;
    const plats = (r.game?.platforms ?? []) as string[];
    // user platform preference from saved entry not in this select; use game platforms lightly
    for (const p of plats) platformCount[p] = (platformCount[p] ?? 0) + 1;
    if (st === "completed" && r.finished_at) {
      const y = new Date(r.finished_at).getFullYear().toString();
      completedByYear[y] = (completedByYear[y] ?? 0) + 1;
    }
  }

  const avgRating = ratedCount ? (ratingSum / ratedCount).toFixed(1) : "-";
  const topGenres = Object.entries(genreCount).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const topPlatforms = Object.entries(platformCount).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const years = Object.entries(completedByYear).sort((a, b) => Number(a[0]) - Number(b[0])).slice(-6);
  const maxYear = Math.max(1, ...years.map(([, v]) => v));

  const cards = [
    { label: "Total de jogos", value: total, icon: Gamepad2, color: "text-primary" },
    { label: "Zerados", value: counts.completed, icon: Trophy, color: "text-primary" },
    { label: "Horas registradas", value: hours.toLocaleString("pt-BR"), icon: Clock, color: "text-[#8ad7ff]" },
    { label: "Nota média", value: avgRating, icon: Star, color: "text-[#ffcc4d]" },
  ];

  return (
    <div className="space-y-8">
      <div>
        <p className="text-[11px] font-bold tracking-[0.22em] uppercase text-primary mb-2">GameTrack</p>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight display-title">ESTATÍSTICAS</h1>
        <p className="mt-3 text-muted max-w-2xl">Números reais da sua jornada gamer, calculados da sua biblioteca.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="card p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold tracking-[0.14em] uppercase text-muted-foreground">{c.label}</span>
              <c.icon size={18} className={c.color} />
            </div>
            <p className="text-3xl font-bold display-title">{c.value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <div className="flex items-center gap-2 mb-5">
            <BarChart3 size={18} className="text-primary" />
            <h2 className="font-bold display-title text-lg">Por status</h2>
          </div>
          <div className="space-y-4">
            {(Object.keys(GAME_STATUS) as GameStatus[]).map((st) => {
              const value = counts[st];
              const pct = total ? Math.round((value / total) * 100) : 0;
              return (
                <div key={st}>
                  <div className="flex items-center justify-between text-sm mb-1.5">
                    <span className="text-[#d8dbe2]">{GAME_STATUS[st].label}</span>
                    <span className="text-muted-foreground">{value} <span className="text-xs">({pct}%)</span></span>
                  </div>
                  <div className="h-2 bg-[#1a1c22] overflow-hidden">
                    <div className="h-full" style={{ width: `${pct}%`, backgroundColor: GAME_STATUS[st].color }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="card p-5">
          <div className="flex items-center gap-2 mb-5">
            <TrendingUp size={18} className="text-primary" />
            <h2 className="font-bold display-title text-lg">Zerados por ano</h2>
          </div>
          {years.length === 0 ? <p className="text-sm text-muted">Nenhum jogo zerado com data registrada ainda.</p> : (
            <div className="flex items-end gap-4 h-48">
              {years.map(([year, value]) => (
                <div key={year} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                  <span className="text-xs text-muted-foreground">{value}</span>
                  <div className="w-full bg-primary/80 min-h-[4px]" style={{ height: `${(value / maxYear) * 100}%` }} />
                  <span className="text-xs text-muted">{year}</span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="card p-5">
          <h2 className="font-bold display-title text-lg mb-4">Gêneros mais jogados</h2>
          {topGenres.length === 0 ? <p className="text-sm text-muted">Adicione jogos à biblioteca para ver seus gêneros.</p> : (
            <ul className="space-y-3">
              {topGenres.map(([name, value], i) => (
                <li key={name} className="flex items-center gap-3">
                  <span className="w-5 text-xs text-muted-foreground">{i + 1}.</span>
                  <span className="flex-1 text-sm text-[#d8dbe2]">{name}</span>
                  <span className="text-sm font-semibold text-primary">{value}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card p-5">
          <h2 className="font-bold display-title text-lg mb-4">Plataformas mais frequentes</h2>
          {topPlatforms.length === 0 ? <p className="text-sm text-muted">Sem dados de plataforma ainda.</p> : (
            <ul className="space-y-3">
              {topPlatforms.map(([name, value], i) => (
                <li key={name} className="flex items-center gap-3">
                  <span className="w-5 text-xs text-muted-foreground">{i + 1}.</span>
                  <span className="flex-1 text-sm text-[#d8dbe2]">{name}</span>
                  <span className="text-sm font-semibold text-primary">{value}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
