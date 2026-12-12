"use client";

import { useEffect, useState } from "react";
import { Search, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { GameCard, type GameCardData } from "@/components/games/game-card";
import { EmptyState } from "@/components/ui/empty-state";
import { Gamepad2 } from "lucide-react";

export function ExploreClient({ initialQuery }: { initialQuery: string }) {
  const [q, setQ] = useState(initialQuery);
  const [results, setResults] = useState<GameCardData[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);

  async function runSearch(term: string) {
    const t = term.trim();
    if (!t) { setResults([]); setTouched(false); return; }
    setLoading(true);
    setError(null);
    setTouched(true);
    try {
      const res = await fetch(`/api/igdb/search?q=${encodeURIComponent(t)}&limit=24`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao buscar jogos.");
      setResults(data.results || []);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erro ao buscar jogos.");
      setResults([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (initialQuery) runSearch(initialQuery);
    else {
      // carrega populares
      (async () => {
        setLoading(true);
        try {
          const res = await fetch("/api/igdb/popular");
          const data = await res.json();
          if (res.ok) setResults(data.results || []);
          else setError(data.error || null);
        } catch { /* silencioso no popular */ }
        finally { setLoading(false); }
      })();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="space-y-6">
      <form onSubmit={(e) => { e.preventDefault(); runSearch(q); }} className="flex gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar por nome do jogo (ex: Elden Ring, Hades, Resident Evil...)"
            className="h-11 w-full border border-border bg-[#121318] pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/60 [clip-path:polygon(10px_0,100%_0,100%_calc(100%-10px),calc(100%-10px)_100%,0_100%,0_10px)]"
          />
        </div>
        <button type="submit" className="h-11 px-6 bg-primary text-[#111] text-sm font-bold tracking-wide hover:bg-primary-hover transition-colors shrink-0 [clip-path:polygon(10px_0,100%_0,100%_calc(100%-10px),calc(100%-10px)_100%,0_100%,0_10px)]">
          Buscar
        </button>
      </form>

      {error && (
        <div className="rounded-lg border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-[#ff9aa2]">
          {error}
          {error.includes("não configurado") && (
            <span className="block mt-1 text-[#e7b3b7]">Configure IGDB_CLIENT_ID e IGDB_CLIENT_SECRET no .env.local (veja o README).</span>
          )}
        </div>
      )}

      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xs font-bold tracking-[0.18em] uppercase text-muted">
            {touched ? `Resultados para "${q.trim()}"` : "Populares agora"}
          </h2>
          {loading && <span className="inline-flex items-center gap-2 text-xs text-muted"><Loader2 size={14} className="animate-spin" /> Buscando...</span>}
        </div>

        {!loading && results.length === 0 && touched && !error && (
          <EmptyState icon={Gamepad2} title="Nenhum jogo encontrado" description="Tente outro nome ou verifique a grafia." />
        )}

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-x-4 gap-y-7">
          {results.map((g) => <GameCard key={g.id} game={g} />)}
        </div>
      </div>
    </div>
  );
}
