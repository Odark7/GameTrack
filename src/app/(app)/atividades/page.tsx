import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  computeActivitiesStats,
  isMissingTableError,
  statusFromLastPlayed,
  type ActivitiesStats,
  type ActivitySession,
  type ActivityStatus,
  type ConnectedAccount,
  type GameActivity,
  type IntegrationAvailability,
  type SyncLog,
} from "@/lib/activities";
import { getPlatform } from "@/lib/platforms";
import { ActivitiesClient, type ActivitiesNoticeData } from "./activities-client";

export const metadata: Metadata = { title: "Atividades" };
export const dynamic = "force-dynamic";

type Props = {
  searchParams: Promise<{ conectado?: string; erro?: string }>;
};

function normalizeActivities(rows: GameActivity[]): GameActivity[] {
  const now = Date.now();
  return rows.map((row) => {
    const lastPlayed = row.last_played_at ? new Date(row.last_played_at).getTime() : null;
    const lastPlayedRecent = lastPlayed != null && now - lastPlayed <= 6 * 60 * 60 * 1000;

    // "Jogando agora" só é confiável por algumas horas (polling da API).
    if (row.is_playing_now && lastPlayedRecent) {
      return { ...row, status: "playing" as ActivityStatus };
    }

    const status = statusFromLastPlayed(row.last_played_at);
    return {
      ...row,
      status,
      is_playing_now: status === "playing",
    };
  });
}

export default async function AtividadesPage({ searchParams }: Props) {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");

  const sp = await searchParams;
  let initialNotice: ActivitiesNoticeData | null = null;
  if (sp.conectado) {
    const platform = getPlatform(sp.conectado);
    initialNotice = {
      type: "success",
      message: `${platform?.name ?? sp.conectado} conectada com sucesso. Use "Sincronizar" para buscar os dados oficiais.`,
    };
  }
  if (sp.erro) {
    initialNotice = { type: "error", message: sp.erro };
  }

  let accounts: ConnectedAccount[] = [];
  let activities: GameActivity[] = [];
  let sessions: ActivitySession[] = [];
  let logs: SyncLog[] = [];
  let setupMissing = false;
  let loadError: string | null = null;

  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const [accountsRes, activitiesRes, sessionsRes, logsRes] = await Promise.all([
      supabase
        .from("connected_accounts")
        .select(
          "id,platform,platform_user_id,platform_username,avatar_url,profile_url,status,last_sync_at,last_error,metadata,created_at"
        )
        .eq("user_id", profile.id)
        .order("created_at", { ascending: true }),
      supabase
        .from("game_activities")
        .select(
          "id,platform,platform_game_id,game_name,cover_url,playtime_minutes,last_played_at,is_playing_now,status,achievements_count,source,metadata,updated_at"
        )
        .eq("user_id", profile.id)
        .order("last_played_at", { ascending: false, nullsFirst: false })
        .limit(400),
      supabase
        .from("activity_sessions")
        .select("id,platform,game_name,started_at,ended_at,duration_minutes,source")
        .eq("user_id", profile.id)
        .order("started_at", { ascending: false })
        .limit(40),
      supabase
        .from("activity_sync_logs")
        .select("id,platform,status,message,synced_at")
        .eq("user_id", profile.id)
        .order("synced_at", { ascending: false })
        .limit(12),
    ]);

    const errors = [accountsRes.error, activitiesRes.error, sessionsRes.error, logsRes.error];
    setupMissing = errors.some((error) => isMissingTableError(error));
    if (!setupMissing) {
      const firstError = errors.find(Boolean);
      if (firstError) loadError = firstError.message;
    }

    accounts = (!setupMissing ? (accountsRes.data as ConnectedAccount[] | null) : null) ?? [];
    activities = normalizeActivities(((!setupMissing ? activitiesRes.data : null) as GameActivity[] | null) ?? []);
    sessions = ((!setupMissing ? sessionsRes.data : null) as ActivitySession[] | null) ?? [];
    logs = ((!setupMissing ? logsRes.data : null) as SyncLog[] | null) ?? [];
  }

  const stats: ActivitiesStats = computeActivitiesStats(activities, accounts);
  const availability: IntegrationAvailability = {
    steam: Boolean(process.env.STEAM_API_KEY),
    discord: Boolean(process.env.DISCORD_CLIENT_ID && process.env.DISCORD_CLIENT_SECRET),
    twitch: Boolean(process.env.TWITCH_CLIENT_ID && process.env.TWITCH_CLIENT_SECRET),
    tokenEncryption: Boolean(
      process.env.ACTIVITIES_TOKEN_SECRET && process.env.ACTIVITIES_TOKEN_SECRET.length >= 16
    ),
  };

  return (
    <ActivitiesClient
      profileName={profile.display_name || profile.username || "Jogador"}
      accounts={accounts}
      activities={activities}
      sessions={sessions}
      logs={logs}
      stats={stats}
      availability={availability}
      setupMissing={setupMissing}
      loadError={loadError}
      initialNotice={initialNotice}
    />
  );
}
