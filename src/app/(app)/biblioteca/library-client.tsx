"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search, Star, Clock, Filter, Gamepad2, SlidersHorizontal } from "lucide-react";
import { GAME_STATUS, type GameStatus } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { EmptyState } from "@/components/ui/empty-state";

type Item = {
  id: string;
  status: GameStatus;
  rating: number | null;
  hours_played: number | null;
  platform: string | null;
  is_favorite: boolean;
  review: string | null;
  updated_at: string;
  game: { id: number; name: string; cover_url: string | null; genres: string[] | null; first_release_date: string | null; rating: number | null } | null;
};

const tabs: { key: "all" | GameStatus; label: string }[] = [
  { key: "all", label: "Todos" },
  { key: "playing", label: "Jogando" },
  { key: "completed", label: "Zerados" },
  { key: "want_to_play", label: "Quero jogar" },
  { key: "dropped", label: "Dropados" },
];

export function LibraryClient({ initialItems, initialStatus, initialQuery }: { initialItems: Item[]; initialStatus: "all" | GameStatus; initialQuery: string }) {
  const [status, setStatus] = useState<"all" | GameStatus>(initialStatus);
  const [q, setQ] = useState(initialQuery);
  const [genre, setGenre] = useState("all");
  const [sort, setSort] = useState("recent");

  const genres = useMemo(() => {
    const s = new Set<string>();
    initialItems.forEach((it) => (it.game?.genres || []).forEach((g) => s.add(g)));
    return Array.from(s).sort((a,b) => a.localeCompare(b));
  }, [initialItems]);

  const items = useMemo(() => {
    let list = [...initialItems];
    if (status !== "all") list = list.filter((i) => i.status === status);
    if (q.trim()) {
      const t = q.trim().toLowerCase();
      list = list.filter((i) => i.game?.name?.toLowerCase().includes(t));
    }
    if (genre !== "all") list = list.filter((i) => (i.game?.genres || []).includes(genre));
    switch (sort) {
      case "name": list.sort((a,b) => (a.game?.name || "").localeCompare(b.game?.name || "")); break;
      case "rating": list.sort((a,b) => (Number(b.rating ?? -1) - Number(a.rating ?? -1))); break;
      case "release": list.sort((a,b) => (b.game?.first_release_date || "").localeCompare(a.game?.first_release_date || "")); break;
      default: list.sort((a,b) => (b.updated_at || "").localeCompare(a.updated_at || ""));
    }
    return list;
  }, [initialItems, status, q, genre, sort]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: initialItems.length, playing: 0, completed: 0, want_to_play: 0, dropped: 0 };
    initialItems.forEach((i) => { c[i.status] = (c[i.status] || 0) + 1; });
    return c;
  }, [initialItems]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setStatus(t.key)}
            className={cn(
              "inline-flex items-center gap-2 px-3 py-2 text-sm font-bold tracking-wide border transition-colors [clip-path:polygon(8px_0,100%_0,100%_calc(100%-8px),calc(100%-8px)_100%,0_100%,0_8px)]",
              status === t.key
                ? "bg-primary/12 text-primary border-primary/35"
                : "bg-surface text-muted border-border hover:text-foreground hover:bg-surface-hover"
            )}
          >
            {t.label}
            <span className={cn("text-[11px] px-1.5 py-0.5 rounded-md", status === t.key ? "bg-primary/20 text-[#e0d9ff]" : "bg-[#1a1f27] text-muted-foreground")}>
              {counts[t.key] || 0}
            </span>
          </button>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Pesquisar na biblioteca..." className="h-10 w-full border border-border bg-[#121318] pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 [clip-path:polygon(8px_0,100%_0,100%_calc(100%-8px),calc(100%-8px)_100%,0_100%,0_8px)]" />
        </div>
        <div className="flex gap-3">
          <div className="relative">
            <Filter size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
            <select value={genre} onChange={(e) => setGenre(e.target.value)} className="h-10 border border-border bg-[#121318] pl-8 pr-8 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 appearance-none [clip-path:polygon(8px_0,100%_0,100%_calc(100%-8px),calc(100%-8px)_100%,0_100%,0_8px)]">
              <option value="all">Todos os gêneros</option>
              {genres.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
          </div>
          <div className="relative">
            <SlidersHorizontal size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
            <select value={sort} onChange={(e) => setSort(e.target.value)} className="h-10 border border-border bg-[#121318] pl-8 pr-8 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 appearance-none [clip-path:polygon(8px_0,100%_0,100%_calc(100%-8px),calc(100%-8px)_100%,0_100%,0_8px)]">
              <option value="recent">Recentes</option>
              <option value="name">Nome (A-Z)</option>
              <option value="rating">Minha nota</option>
              <option value="release">Lançamento</option>
            </select>
          </div>
        </div>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={Gamepad2}
          title={initialItems.length === 0 ? "Sua biblioteca está vazia" : "Nenhum jogo encontrado"}
          description={initialItems.length === 0 ? "Pesquise um jogo e adicione para começar a montar sua coleção." : "Tente ajustar os filtros ou a busca."}
          action={initialItems.length === 0 ? <Link href="/explorar" className="inline-flex h-10 items-center rounded-lg bg-primary px-5 text-sm font-bold text-[#111] hover:bg-primary-hover [clip-path:polygon(10px_0,100%_0,100%_calc(100%-10px),calc(100%-10px)_100%,0_100%,0_10px)]">Explorar jogos</Link> : undefined}
        />
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-x-4 gap-y-7">
          {items.map((item) => {
            const st = GAME_STATUS[item.status];
            const game = item.game;
            return (
              <Link key={item.id} href={game ? `/jogos/${game.id}` : "#"} className="group block">
                <div className="aspect-[3/4] rounded-xl overflow-hidden bg-surface-elevated border border-border group-hover:border-primary/50 transition-all relative">
                  {game?.cover_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={game.cover_url} alt={game.name} className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" loading="lazy" />
                  ) : (
                    <div className="h-full w-full flex items-center justify-center text-muted"><Gamepad2 size={28} /></div>
                  )}
                  <div className="absolute top-2 left-2">
                    <span className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-semibold border backdrop-blur-sm" style={{ backgroundColor: "rgba(10,12,15,0.72)", borderColor: st.color + "55", color: st.color }}>
                      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: st.color }} />
                      {st.label}
                    </span>
                  </div>
                  {item.is_favorite && (
                    <div className="absolute top-2 right-2 h-6 w-6 rounded-md bg-black/60 backdrop-blur flex items-center justify-center text-[#f2b24a]">
                      <Star size={12} className="fill-current" />
                    </div>
                  )}
                </div>
                <div className="mt-2.5 px-0.5">
                  <h3 className="text-sm font-medium text-foreground leading-snug line-clamp-2 group-hover:text-primary transition-colors">{game?.name || "Jogo"}</h3>
                  <div className="mt-1 flex items-center gap-2 text-[11px] text-muted">
                    {item.rating != null && <span className="inline-flex items-center gap-1 text-[#ffcc4d]"><Star size={10} className="fill-current" /> {Number(item.rating).toFixed(1)}</span>}
                    {item.hours_played != null && <span className="inline-flex items-center gap-1"><Clock size={10} /> {Number(item.hours_played)}h</span>}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
