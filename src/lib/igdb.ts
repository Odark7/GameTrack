import { createClient } from "@/lib/supabase/server";

export interface IGDBGame {
  id: number;
  slug?: string;
  name: string;
  summary?: string;
  cover?: { id: number; image_id: string };
  first_release_date?: number; // unix seconds
  genres?: { id: number; name: string }[];
  platforms?: { id: number; name: string }[];
  involved_companies?: { company: { name: string }; developer: boolean; publisher: boolean }[];
  aggregated_rating?: number;
  aggregated_rating_count?: number;
  rating?: number;
  rating_count?: number;
  url?: string;
  websites?: { url: string; category: number }[];
}

let tokenCache: { token: string; expiresAt: number } | null = null;

async function getTwitchToken(): Promise<string> {
  if (tokenCache && tokenCache.expiresAt > Date.now() + 60_000) return tokenCache.token;
  const clientId = process.env.IGDB_CLIENT_ID;
  const clientSecret = process.env.IGDB_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    throw new Error("IGDB não configurado. Defina IGDB_CLIENT_ID e IGDB_CLIENT_SECRET no .env.local.");
  }
  const res = await fetch(
    `https://id.twitch.tv/oauth2/token?client_id=${encodeURIComponent(clientId)}&client_secret=${encodeURIComponent(clientSecret)}&grant_type=client_credentials`,
    { method: "POST", next: { revalidate: 0 } }
  );
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Falha ao autenticar na Twitch/IGDB: ${res.status} ${text}`);
  }
  const data = await res.json();
  tokenCache = {
    token: data.access_token,
    expiresAt: Date.now() + (data.expires_in ?? 3600) * 1000,
  };
  return tokenCache.token;
}

export function igdbImage(imageId: string, size: "cover_small" | "cover_big" | "screenshot_med" | "720p" | "1080p" = "cover_big") {
  return `https://images.igdb.com/igdb/image/upload/t_${size}/${imageId}.jpg`;
}

export async function igdbFetch<T>(endpoint: string, body: string): Promise<T> {
  const clientId = process.env.IGDB_CLIENT_ID;
  if (!clientId) throw new Error("IGDB_CLIENT_ID não configurado.");
  const token = await getTwitchToken();
  const res = await fetch(`https://api.igdb.com/v4/${endpoint}`, {
    method: "POST",
    headers: {
      "Client-ID": clientId,
      Authorization: `Bearer ${token}`,
      "Content-Type": "text/plain",
      Accept: "application/json",
    },
    body,
    next: { revalidate: 300 },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Erro IGDB (${res.status}): ${text}`);
  }
  return res.json() as Promise<T>;
}

const GAME_FIELDS = `
  fields id, slug, name, summary, cover.image_id, first_release_date,
    genres.name, platforms.name,
    involved_companies.company.name, involved_companies.developer, involved_companies.publisher,
    aggregated_rating, aggregated_rating_count, rating, rating_count, url, websites.url, websites.category;
`;

export async function searchGames(query: string, limit = 20, offset = 0): Promise<IGDBGame[]> {
  const q = query.replace(/"/g, '\\"').trim();
  if (!q) return [];
  return igdbFetch<IGDBGame[]>(
    "games",
    `search "${q}"; ${GAME_FIELDS} limit ${limit}; offset ${offset}; where cover != null;`
  );
}

export async function getGameById(id: number): Promise<IGDBGame | null> {
  const list = await igdbFetch<IGDBGame[]>("games", `${GAME_FIELDS} where id = ${id}; limit 1;`);
  return list[0] ?? null;
}

export async function getGamesByIds(ids: number[]): Promise<IGDBGame[]> {
  if (ids.length === 0) return [];
  const clean = ids.filter((n) => Number.isFinite(n)).slice(0, 50);
  return igdbFetch<IGDBGame[]>("games", `${GAME_FIELDS} where id = (${clean.join(",")}); limit 50;`);
}

export async function popularGames(limit = 20): Promise<IGDBGame[]> {
  return igdbFetch<IGDBGame[]>(
    "games",
    `${GAME_FIELDS} sort total_rating_count desc; limit ${limit}; where total_rating_count != null & cover != null;`
  );
}

export function mapIgdbToGame(g: IGDBGame) {
  const dev = g.involved_companies?.find((c) => c.developer)?.company?.name ?? null;
  const pub = g.involved_companies?.find((c) => c.publisher)?.company?.name ?? null;
  const coverId = g.cover?.image_id;
  const website = g.websites?.find((w) => w.category === 1)?.url || g.websites?.[0]?.url || g.url || null;
  return {
    id: g.id,
    slug: g.slug ?? null,
    name: g.name,
    summary: g.summary ?? null,
    cover_url: coverId ? igdbImage(coverId, "cover_big") : null,
    cover_thumb_url: coverId ? igdbImage(coverId, "cover_small") : null,
    first_release_date: g.first_release_date ? new Date(g.first_release_date * 1000).toISOString().slice(0, 10) : null,
    genres: g.genres?.map((x) => x.name) ?? [],
    platforms: g.platforms?.map((x) => x.name) ?? [],
    developer: dev,
    publisher: pub,
    rating: g.aggregated_rating ? Number((g.aggregated_rating / 10).toFixed(2)) : (g.rating ? Number((g.rating / 10).toFixed(2)) : null),
    rating_count: g.aggregated_rating_count ?? g.rating_count ?? null,
    igdb_url: g.url ?? null,
    website_url: website,
    raw: g,
    updated_at: new Date().toISOString(),
  };
}

export async function upsertGameCache(igdbId: number) {
  const g = await getGameById(igdbId);
  if (!g) return null;
  const mapped = mapIgdbToGame(g);
  const supabase = await createClient();
  const { data, error } = await supabase.from("games").upsert(mapped, { onConflict: "id" }).select("*").single();
  if (error) {
    // If not authenticated or RLS blocks, return mapped object anyway (still usable for display)
    return mapped;
  }
  return data;
}
