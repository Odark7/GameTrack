import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Trophy, Star, Gamepad2 } from "lucide-react";

export const metadata: Metadata = { title: "Ranking" };

export default async function RankingPage() {
  const supabase = await createClient();

  const [{ data: completedRows }, { data: ratedRows }] = await Promise.all([
    supabase.from("user_games").select("game_id, game:games(id,name,cover_url,rating,genres)").eq("status", "completed"),
    supabase.from("user_games").select("game_id,rating,game:games(id,name,cover_url,rating,genres)").not("rating", "is", null),
  ]);

  const completedCount: Record<number, { game: any; count: number }> = {};
  for (const r of (completedRows ?? []) as any[]) {
    const id = r.game_id as number;
    if (!completedCount[id]) completedCount[id] = { game: r.game, count: 0 };
    completedCount[id].count++;
  }
  const topCompleted = Object.values(completedCount).sort((a, b) => b.count - a.count).slice(0, 20);

  const ratingAgg: Record<number, { game: any; sum: number; count: number }> = {};
  for (const r of (ratedRows ?? []) as any[]) {
    const id = r.game_id as number;
    if (!ratingAgg[id]) ratingAgg[id] = { game: r.game, sum: 0, count: 0 };
    ratingAgg[id].sum += r.rating as number;
    ratingAgg[id].count++;
  }
  const topRated = Object.values(ratingAgg)
    .filter((x) => x.count >= 1)
    .sort((a, b) => (b.sum / b.count) - (a.sum / a.count) || b.count - a.count)
    .slice(0, 20);

  function List({ items, kind }: { items: { game: any; value: string; sub: string }[]; kind: "completed" | "rated" }) {
    return (
      <div className="card overflow-hidden">
        {items.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted">Ainda sem dados suficientes. Quando usuários adicionarem jogos, o ranking aparece aqui.</div>
        ) : (
          <ul className="divide-y divide-border">
            {items.map((item, i) => (
              <li key={item.game?.id ?? i} className="flex items-center gap-4 p-4 hover:bg-surface-hover/40">
                <span className={`w-8 text-center font-bold display-title ${i < 3 ? "text-primary" : "text-muted-foreground"}`}>{i + 1}</span>
                <div className="h-14 w-10 bg-[#1a1c22] border border-border overflow-hidden shrink-0">
                  {item.game?.cover_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.game.cover_url} alt={item.game?.name} className="h-full w-full object-cover" />
                  ) : <div className="h-full w-full flex items-center justify-center text-muted-foreground"><Gamepad2 size={16} /></div>}
                </div>
                <div className="min-w-0 flex-1">
                  <Link href={item.game?.id ? `/jogos/${item.game.id}` : "#"} className="font-semibold hover:text-primary block truncate">{item.game?.name || "Jogo"}</Link>
                  <p className="text-xs text-muted-foreground truncate">{(item.game?.genres ?? []).slice(0, 2).join(" • ") || "—"}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-primary">{item.value}</p>
                  <p className="text-[11px] text-muted-foreground">{item.sub}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <p className="text-[11px] font-bold tracking-[0.22em] uppercase text-primary mb-2">GameTrack</p>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight display-title">RANKING</h1>
        <p className="mt-3 text-muted max-w-2xl">Rankings reais baseados na atividade dos usuários na plataforma.</p>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Trophy size={18} className="text-primary" />
            <h2 className="font-bold display-title text-xl">Mais zerados</h2>
          </div>
          <List kind="completed" items={topCompleted.map((x) => ({ game: x.game, value: String(x.count), sub: x.count === 1 ? "jogador" : "jogadores" }))} />
        </section>
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Star size={18} className="text-[#ffcc4d]" />
            <h2 className="font-bold display-title text-xl">Melhor avaliados (comunidade)</h2>
          </div>
          <List kind="rated" items={topRated.map((x) => ({ game: x.game, value: (x.sum / x.count).toFixed(1), sub: `${x.count} nota(s)` }))} />
        </section>
      </div>
    </div>
  );
}
