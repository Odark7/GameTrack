import type { SupabaseClient } from "@supabase/supabase-js";
import { statusFromLastPlayed } from "@/lib/activities";

/**
 * Integração real com a API oficial Steam Web (Valve).
 * Todos os dados vêm da API — nada é simulado.
 * A chave STEAM_API_KEY fica apenas no servidor.
 */

const STEAM_API = "https://api.steampowered.com";
const REQUEST_TIMEOUT_MS = 15_000;

export function isSteamConfigured(): boolean {
  return Boolean(process.env.STEAM_API_KEY);
}

type SteamPlayer = {
  steamid: string;
  personaname?: string;
  profileurl?: string;
  avatarfull?: string;
  avatar?: string;
  personastate?: number;
  communityvisibilitystate?: number;
  gameid?: string;
  gameextrainfo?: string;
};

type SteamGame = {
  appid: number;
  name?: string;
  playtime_forever?: number;
  playtime_2weeks?: number;
  rtime_last_played?: number;
};

async function steamGet<T>(path: string, params: Record<string, string>): Promise<T> {
  const key = process.env.STEAM_API_KEY;
  if (!key) throw new Error("STEAM_API_KEY não configurada no servidor.");

  const query = new URLSearchParams({ ...params, key, format: "json" });
  let response: Response;
  try {
    response = await fetch(`${STEAM_API}${path}?${query.toString()}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch {
    throw new Error("Não foi possível falar com a API da Steam agora. Tente novamente em instantes.");
  }

  if (response.status === 401 || response.status === 403) {
    throw new Error("A Steam recusou a requisição. Verifique se STEAM_API_KEY é válida e se o perfil está público.");
  }
  if (!response.ok) {
    throw new Error(`A Steam respondeu com erro ${response.status}.`);
  }

  const json = (await response.json()) as T & { response?: { error?: string } };
  if (json?.response && typeof json.response === "object" && json.response.error) {
    throw new Error(`Steam: ${json.response.error}`);
  }
  return json;
}

function isSteamId64(value: string): boolean {
  return /^\d{17}$/.test(value);
}

export async function resolveSteamId(input: string): Promise<string> {
  const trimmed = input.trim();
  if (!trimmed) throw new Error("Informe seu SteamID64 ou o link do seu perfil Steam.");

  const profileMatch = trimmed.match(/\/profiles\/(\d{17})/i);
  if (profileMatch) return profileMatch[1];
  if (isSteamId64(trimmed)) return trimmed;

  const vanityMatch = trimmed.match(/\/id\/([^/?#]+)/i);
  const vanity = vanityMatch ? vanityMatch[1] : trimmed;
  if (!/^[a-zA-Z0-9_-]{2,64}$/.test(vanity)) {
    throw new Error("Formato inválido. Use o SteamID64 (17 dígitos) ou o link steamcommunity.com/id/seu-nome.");
  }

  const data = await steamGet<{ response?: { success?: number; steamid?: string; message?: string } }>(
    "/ISteamUser/ResolveVanityURL/v1/",
    { vanityurl: vanity }
  );
  const steamId = data.response?.steamid;
  if (!steamId || data.response?.success !== 1) {
    throw new Error("Não encontramos esse perfil Steam. Confira o link ou use o SteamID64.");
  }
  return steamId;
}

export async function getSteamPlayer(steamId: string): Promise<SteamPlayer> {
  const data = await steamGet<{ response?: { players?: SteamPlayer[] } }>("/ISteamUser/GetPlayerSummaries/v2/", {
    steamids: steamId,
  });
  const player = data.response?.players?.[0];
  if (!player) throw new Error("Perfil Steam não encontrado.");
  return player;
}

async function getOwnedGames(steamId: string): Promise<SteamGame[]> {
  const data = await steamGet<{ response?: { games?: SteamGame[] } }>("/IPlayerService/GetOwnedGames/v1/", {
    steamid: steamId,
    include_appinfo: "1",
    include_played_free_games: "1",
  });
  return data.response?.games ?? [];
}

async function getRecentlyPlayedGames(steamId: string): Promise<SteamGame[]> {
  const data = await steamGet<{ response?: { games?: SteamGame[] } }>(
    "/IPlayerService/GetRecentlyPlayedGames/v1/",
    { steamid: steamId, count: "20" }
  );
  return data.response?.games ?? [];
}

async function countAchievements(steamId: string, appId: number): Promise<number | null> {
  try {
    const data = await steamGet<{
      playerstats?: { success?: boolean; achievements?: { achieved?: number }[] };
    }>("/ISteamUserStats/GetPlayerAchievements/v1/", {
      steamid: steamId,
      appid: String(appId),
    });
    const achievements = data.playerstats?.achievements;
    if (!achievements) return null;
    return achievements.filter((achievement) => achievement.achieved === 1).length;
  } catch {
    return null;
  }
}

export type SteamSyncResult = {
  message: string;
  activityCount: number;
  playingNow: string | null;
  sessionsClosed: number;
};

export async function syncSteamAccount({
  supabase,
  userId,
  accountId,
  steamId,
}: {
  supabase: SupabaseClient;
  userId: string;
  accountId: string | null;
  steamId: string;
}): Promise<SteamSyncResult> {
  const [player, owned, recent] = await Promise.all([
    getSteamPlayer(steamId),
    getOwnedGames(steamId),
    getRecentlyPlayedGames(steamId),
  ]);

  const recentMap = new Map<number, SteamGame>();
  for (const game of recent) recentMap.set(game.appid, game);

  const playingAppId = player.gameid ? Number(player.gameid) : null;

  const combined = new Map<number, SteamGame>();
  for (const game of owned) {
    if (
      (game.playtime_forever ?? 0) > 0 ||
      recentMap.has(game.appid) ||
      game.appid === playingAppId
    ) {
      combined.set(game.appid, game);
    }
  }
  for (const game of recent) {
    const existing = combined.get(game.appid);
    combined.set(game.appid, {
      ...existing,
      ...game,
      playtime_forever: existing?.playtime_forever ?? game.playtime_forever,
    });
  }

  const games = Array.from(combined.values())
    .sort((a, b) => {
      const aRecent = recentMap.get(a.appid)?.rtime_last_played ?? a.rtime_last_played ?? 0;
      const bRecent = recentMap.get(b.appid)?.rtime_last_played ?? b.rtime_last_played ?? 0;
      return bRecent - aRecent || (b.playtime_forever ?? 0) - (a.playtime_forever ?? 0);
    })
    .slice(0, 250);

  const now = new Date();

  // Limpa o estado "jogando agora" antes de reaplicar.
  await supabase
    .from("game_activities")
    .update({ is_playing_now: false })
    .eq("user_id", userId)
    .eq("platform", "steam");

  const rows = games.map((game) => {
    const isPlaying = playingAppId === game.appid;
    const lastPlayedUnix = Math.max(
      game.rtime_last_played ?? 0,
      recentMap.get(game.appid)?.rtime_last_played ?? 0
    );
    // Enquanto o jogo está aberto, a Steam pode manter rtime_last_played antigo.
    // Forçamos "agora" para o status "Jogando agora" não ser rebaixado na interface.
    const lastPlayedAt = isPlaying
      ? now.toISOString()
      : lastPlayedUnix > 0
        ? new Date(lastPlayedUnix * 1000).toISOString()
        : null;
    return {
      user_id: userId,
      account_id: accountId,
      platform: "steam",
      platform_game_id: String(game.appid),
      game_name: game.name || `Steam App ${game.appid}`,
      cover_url: `https://cdn.cloudflare.steamstatic.com/steam/apps/${game.appid}/library_600x900.jpg`,
      playtime_minutes: Math.max(0, Math.round(game.playtime_forever ?? 0)),
      last_played_at: lastPlayedAt,
      is_playing_now: isPlaying,
      status: isPlaying ? "playing" : statusFromLastPlayed(lastPlayedAt),
      source: "api",
      metadata: {
        appid: game.appid,
        playtime_2weeks: game.playtime_2weeks ?? 0,
        steam_id: steamId,
      },
    };
  });

  let upserted: { id: string; platform_game_id: string | null }[] = [];
  if (rows.length > 0) {
    const { data, error } = await supabase
      .from("game_activities")
      .upsert(rows, { onConflict: "user_id,platform,platform_game_id" })
      .select("id,platform_game_id");
    if (error) throw new Error(`Falha ao salvar atividades da Steam: ${error.message}`);
    upserted = (data as { id: string; platform_game_id: string | null }[]) ?? [];
  }

  // ---- Sessões (histórico real, construído pelo polling da API) ----
  const { data: openSessions } = await supabase
    .from("activity_sessions")
    .select("id,activity_id,started_at,game_name")
    .eq("user_id", userId)
    .eq("platform", "steam")
    .is("ended_at", null);

  const playingRow = playingAppId
    ? upserted.find((row) => row.platform_game_id === String(playingAppId))
    : undefined;

  let sessionsClosed = 0;
  const sessionsToClose = (openSessions ?? []).filter(
    (session) => !playingRow || session.activity_id !== playingRow.id
  );
  for (const session of sessionsToClose) {
    const started = new Date(session.started_at).getTime();
    const duration = Number.isFinite(started)
      ? Math.max(1, Math.round((now.getTime() - started) / 60_000))
      : null;
    const { error } = await supabase
      .from("activity_sessions")
      .update({ ended_at: now.toISOString(), duration_minutes: duration })
      .eq("id", session.id)
      .eq("user_id", userId);
    if (!error) sessionsClosed += 1;
  }

  if (playingRow) {
    const hasOpenForPlaying = (openSessions ?? []).some(
      (session) => session.activity_id === playingRow.id
    );
    if (!hasOpenForPlaying) {
      await supabase.from("activity_sessions").insert({
        user_id: userId,
        activity_id: playingRow.id,
        platform: "steam",
        game_name: player.gameextrainfo || "Jogo na Steam",
        started_at: now.toISOString(),
        source: "api",
      });
    }
  }

  // ---- Conquistas dos 3 jogos mais relevantes (limite para não abusar da API) ----
  const achievementTargets = games
    .filter((game) => (game.playtime_forever ?? 0) > 0)
    .slice(0, 3);
  for (const game of achievementTargets) {
    const count = await countAchievements(steamId, game.appid);
    if (count == null) continue;
    await supabase
      .from("game_activities")
      .update({ achievements_count: count })
      .eq("user_id", userId)
      .eq("platform", "steam")
      .eq("platform_game_id", String(game.appid));
  }

  // ---- Atualiza identidade e último sync ----
  await supabase
    .from("connected_accounts")
    .update({
      platform_username: player.personaname ?? undefined,
      avatar_url: player.avatarfull ?? player.avatar ?? undefined,
      profile_url: player.profileurl ?? undefined,
      status: "connected",
      last_sync_at: now.toISOString(),
      last_error: null,
    })
    .eq("user_id", userId)
    .eq("platform", "steam");

  const playingNow = player.gameextrainfo ?? null;
  return {
    message: playingNow
      ? `Sincronizado: ${rows.length} jogos. Jogando agora: ${playingNow}.`
      : `Sincronizado: ${rows.length} jogos com atividade.`,
    activityCount: rows.length,
    playingNow,
    sessionsClosed,
  };
}
