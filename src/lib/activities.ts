export type ActivityStatus = "playing" | "recent" | "offline";
export type ActivityFilter = "all" | ActivityStatus;
export type ActivitySource = "api" | "manual" | "imported";

export type ConnectedAccount = {
  id: string;
  platform: string;
  platform_user_id: string | null;
  platform_username: string | null;
  avatar_url: string | null;
  profile_url: string | null;
  status: "connected" | "disconnected" | "error" | "pending";
  last_sync_at: string | null;
  last_error: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
};

export type GameActivity = {
  id: string;
  platform: string;
  platform_game_id: string | null;
  game_name: string;
  cover_url: string | null;
  playtime_minutes: number | null;
  last_played_at: string | null;
  is_playing_now: boolean;
  status: ActivityStatus;
  achievements_count: number | null;
  source: ActivitySource;
  metadata: Record<string, unknown>;
  updated_at: string;
};

export type ActivitySession = {
  id: string;
  platform: string;
  game_name: string;
  started_at: string;
  ended_at: string | null;
  duration_minutes: number | null;
  source: ActivitySource;
};

export type SyncLog = {
  id: string;
  platform: string;
  status: "success" | "error" | "partial";
  message: string | null;
  synced_at: string;
};

export type ActivitiesStats = {
  totalGames: number;
  totalMinutes: number;
  connectedPlatforms: number;
  mostPlayed: { name: string; minutes: number } | null;
  lastActivityAt: string | null;
};

export type IntegrationAvailability = {
  steam: boolean;
  discord: boolean;
  twitch: boolean;
  tokenEncryption: boolean;
};

export const ACTIVITY_STATUS_META: Record<
  ActivityStatus,
  { label: string; badge: string; dot: string; description: string }
> = {
  playing: {
    label: "Jogando agora",
    badge: "bg-primary/12 text-[#d7ff8a] border-primary/35",
    dot: "bg-primary",
    description: "Sessão em andamento",
  },
  recent: {
    label: "Recentemente jogado",
    badge: "bg-[#8ad7ff]/12 text-[#b7e8ff] border-[#8ad7ff]/30",
    dot: "bg-[#8ad7ff]",
    description: "Jogado nos últimos 7 dias",
  },
  offline: {
    label: "Inativo",
    badge: "bg-surface-elevated text-muted border-border",
    dot: "bg-muted-foreground",
    description: "Sem atividade recente",
  },
};

export const ACTIVITY_FILTERS: { id: ActivityFilter; label: string }[] = [
  { id: "all", label: "Todas" },
  { id: "playing", label: "Jogando agora" },
  { id: "recent", label: "Recentes" },
  { id: "offline", label: "Histórico" },
];

export function statusFromLastPlayed(lastPlayed: string | null | undefined): ActivityStatus {
  if (!lastPlayed) return "offline";
  const diff = Date.now() - new Date(lastPlayed).getTime();
  if (!Number.isFinite(diff)) return "offline";
  return diff <= 7 * 24 * 60 * 60 * 1000 ? "recent" : "offline";
}

export function formatMinutes(minutes: number | null | undefined): string {
  if (minutes == null || !Number.isFinite(minutes) || minutes <= 0) return "0h";
  if (minutes < 60) return `${Math.round(minutes)} min`;
  const hours = minutes / 60;
  const rounded = hours >= 100 ? Math.round(hours) : Math.round(hours * 10) / 10;
  return `${rounded.toLocaleString("pt-BR")} h`;
}

export function formatDuration(minutes: number | null | undefined): string {
  if (minutes == null || !Number.isFinite(minutes) || minutes <= 0) return "—";
  if (minutes < 60) return `${Math.round(minutes)} min`;
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return m > 0 ? `${h}h ${m}min` : `${h}h`;
}

export function formatRelative(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  const diff = Date.now() - date.getTime();
  if (!Number.isFinite(diff)) return "—";
  const abs = Math.abs(diff);
  const rtf = new Intl.RelativeTimeFormat("pt-BR", { numeric: "auto" });
  if (abs < 60_000) return "agora";
  if (abs < 3_600_000) return rtf.format(-Math.round(diff / 60_000), "minute");
  if (abs < 86_400_000) return rtf.format(-Math.round(diff / 3_600_000), "hour");
  if (abs < 30 * 86_400_000) return rtf.format(-Math.round(diff / 86_400_000), "day");
  return date.toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "—";
  return date.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function computeActivitiesStats(
  activities: GameActivity[],
  accounts: ConnectedAccount[]
): ActivitiesStats {
  const totalGames = activities.length;
  const totalMinutes = activities.reduce((sum, item) => sum + (item.playtime_minutes || 0), 0);
  const connectedPlatforms = new Set(
    accounts.filter((account) => account.status === "connected").map((account) => account.platform)
  ).size;

  let mostPlayed: ActivitiesStats["mostPlayed"] = null;
  for (const activity of activities) {
    const minutes = activity.playtime_minutes || 0;
    if (minutes <= 0) continue;
    if (!mostPlayed || minutes > mostPlayed.minutes) {
      mostPlayed = { name: activity.game_name, minutes };
    }
  }

  let lastActivityAt: string | null = null;
  for (const activity of activities) {
    if (!activity.last_played_at) continue;
    if (!lastActivityAt || new Date(activity.last_played_at) > new Date(lastActivityAt)) {
      lastActivityAt = activity.last_played_at;
    }
  }

  return { totalGames, totalMinutes, connectedPlatforms, mostPlayed, lastActivityAt };
}

export function slugifyGameName(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function isMissingTableError(error: { code?: string | null; message?: string | null } | null | undefined): boolean {
  if (!error) return false;
  if (error.code === "PGRST205") return true;
  return typeof error.message === "string" && /could not find the table|does not exist|schema cache/i.test(error.message);
}
