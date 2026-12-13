import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getGameById, mapIgdbToGame } from "@/lib/igdb";
import { getCurrentProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { AddToLibrary } from "./add-to-library";
import { Calendar, Building2, Star, ExternalLink, Gamepad2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const gameId = Number(id);
  if (!Number.isFinite(gameId)) return { title: "Jogo" };
  try {
    const g = await getGameById(gameId);
    return { title: g?.name || "Jogo" };
  } catch {
    return { title: "Jogo" };
  }
}

export default async function GamePage({ params }: Props) {
  const { id } = await params;
  const gameId = Number(id);
  if (!Number.isFinite(gameId)) notFound();

  let game: ReturnType<typeof mapIgdbToGame> | null = null;
  let error: string | null = null;
  try {
    const g = await getGameById(gameId);
    if (!g) notFound();
    game = mapIgdbToGame(g);
  } catch (e: unknown) {
    error = e instanceof Error ? e.message : "Erro ao carregar jogo.";
  }

  const profile = await getCurrentProfile();
  let userGame: { id: string; status: "playing"|"completed"|"dropped"|"want_to_play"; rating: number | null; hours_played: number | null; platform: string | null; is_favorite: boolean; review: string | null; started_at: string | null; finished_at: string | null } | null = null;
  if (profile && isSupabaseConfigured() && game) {
    const supabase = await createClient();
    // garante que o jogo existe no cache local (para FK da biblioteca)
    await supabase.from("games").upsert({
      id: game.id, slug: game.slug, name: game.name, summary: game.summary,
      cover_url: game.cover_url, cover_thumb_url: game.cover_thumb_url,
      first_release_date: game.first_release_date, genres: game.genres, platforms: game.platforms,
      developer: game.developer, publisher: game.publisher, rating: game.rating,
      rating_count: game.rating_count, igdb_url: game.igdb_url, website_url: game.website_url,
      updated_at: new Date().toISOString(),
    }, { onConflict: "id" });

    const { data } = await supabase.from("user_games").select("id,status,rating,hours_played,platform,is_favorite,review,started_at,finished_at").eq("user_id", profile.id).eq("game_id", game.id).maybeSingle();
    userGame = data;
  }

  if (error || !game) {
    return (
      <div className="card p-8 text-center">
        <h1 className="text-xl font-semibold">Não foi possível carregar o jogo</h1>
        <p className="mt-2 text-sm text-muted">{error || "Jogo não encontrado."}</p>
      </div>
    );
  }

  const year = game.first_release_date ? new Date(game.first_release_date).getFullYear() : null;

  return (
    <div className="space-y-6">
      <div className="relative rounded-2xl border border-border bg-surface">
        {game.cover_url && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl">
            <div className="absolute inset-0 opacity-20 blur-2xl scale-110" style={{ backgroundImage: `url(${game.cover_url})`, backgroundSize: "cover", backgroundPosition: "center" }} />
          </div>
        )}
        <div className="relative p-5 sm:p-8 flex flex-col sm:flex-row gap-6">
          <div className="w-40 sm:w-52 shrink-0 mx-auto sm:mx-0">
            <div className="aspect-[3/4] rounded-xl overflow-hidden border border-border bg-surface-elevated shadow-xl">
              {game.cover_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={game.cover_url} alt={game.name} className="h-full w-full object-cover" />
              ) : (
                <div className="h-full w-full flex items-center justify-center text-muted"><Gamepad2 size={40} /></div>
              )}
            </div>
          </div>

          <div className="flex-1 min-w-0">
            <p className="text-sm text-primary font-medium mb-2">Jogo</p>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-balance">{game.name}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted">
              {year && <span className="inline-flex items-center gap-1.5"><Calendar size={14} /> {year}</span>}
              {game.developer && <span className="inline-flex items-center gap-1.5"><Building2 size={14} /> {game.developer}</span>}
              {game.rating != null && <span className="inline-flex items-center gap-1.5 text-[#f2d06b]"><Star size={14} className="fill-current" /> {Number(game.rating).toFixed(1)} <span className="text-muted">/ 10</span></span>}
            </div>

            {game.genres && game.genres.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {game.genres.map((g) => <Badge key={g} className="bg-[#1a1f28] text-[#cfd5dd] border-border">{g}</Badge>)}
              </div>
            )}

            {game.summary && (
              <p className="mt-5 text-sm text-[#c3c9d1] leading-relaxed max-w-3xl line-clamp-6">{game.summary}</p>
            )}

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <AddToLibrary game={game} initial={userGame} />
              {game.website_url && (
                <a href={game.website_url} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center gap-2 rounded-lg border border-border px-4 text-sm text-muted hover:text-foreground hover:bg-surface-hover transition-colors">
                  Site oficial <ExternalLink size={14} />
                </a>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="card p-5">
          <h2 className="text-sm font-semibold mb-3">Detalhes</h2>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-4"><dt className="text-muted">Lançamento</dt><dd className="text-foreground text-right">{game.first_release_date ? new Date(game.first_release_date).toLocaleDateString("pt-BR") : "—"}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-muted">Desenvolvedora</dt><dd className="text-foreground text-right">{game.developer || "—"}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-muted">Publicadora</dt><dd className="text-foreground text-right">{game.publisher || "—"}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-muted">Nota IGDB</dt><dd className="text-foreground text-right">{game.rating != null ? `${Number(game.rating).toFixed(1)} / 10` : "—"}</dd></div>
          </dl>
        </div>
        <div className="card p-5 sm:col-span-2 lg:col-span-2">
          <h2 className="text-sm font-semibold mb-3">Plataformas</h2>
          {game.platforms && game.platforms.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {game.platforms.map((p) => <span key={p} className="px-2.5 py-1 rounded-md bg-[#151922] border border-border text-xs text-[#cfd5dd]">{p}</span>)}
            </div>
          ) : <p className="text-sm text-muted">Informação não disponível.</p>}
          {game.summary && (
            <div className="mt-5">
              <h2 className="text-sm font-semibold mb-2">Sobre</h2>
              <p className="text-sm text-muted leading-relaxed whitespace-pre-line">{game.summary}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
