"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock3,
  Database,
  ExternalLink,
  Flame,
  Gamepad2,
  History,
  Link2,
  Plus,
  Radio,
  RefreshCw,
  Search,
  ShieldAlert,
  TimerReset,
  Trophy,
  Unplug,
  X,
  XCircle,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { cn } from "@/lib/utils";
import {
  ACTIVITY_FILTERS,
  ACTIVITY_STATUS_META,
  formatDateTime,
  formatDuration,
  formatMinutes,
  formatRelative,
  type ActivitiesStats,
  type ActivityFilter,
  type ActivitySession,
  type ConnectedAccount,
  type GameActivity,
  type IntegrationAvailability,
  type SyncLog,
} from "@/lib/activities";
import {
  getPlatform,
  LINKABLE_PLATFORM_CATEGORIES,
  LINKABLE_PLATFORMS,
  PLATFORMS,
  SUPPORT_LABEL,
  type PlatformDefinition,
} from "@/lib/platforms";

export type ActivitiesNoticeData = {
  type: "success" | "error" | "info";
  message: string;
};

type Props = {
  profileName: string;
  accounts: ConnectedAccount[];
  activities: GameActivity[];
  sessions: ActivitySession[];
  logs: SyncLog[];
  stats: ActivitiesStats;
  availability: IntegrationAvailability;
  setupMissing: boolean;
  loadError: string | null;
  initialNotice: ActivitiesNoticeData | null;
};

type SyncResult = { platform: string; status: "success" | "partial" | "error"; message: string };

function localDateTimeValue(date = new Date()): string {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

function platformName(id: string): string {
  return getPlatform(id)?.name ?? id;
}

function PlatformLogo({ platform, size = 36 }: { platform: string; size?: number }) {
  const definition = getPlatform(platform);
  const [failed, setFailed] = useState(false);

  if (!definition) {
    return (
      <span
        className="inline-flex shrink-0 items-center justify-center border border-border bg-surface-elevated text-muted"
        style={{ width: size, height: size }}
      >
        <Gamepad2 size={size * 0.5} />
      </span>
    );
  }

  return (
    <span
      className="inline-flex shrink-0 items-center justify-center border"
      style={{
        width: size,
        height: size,
        backgroundColor: `${definition.color}14`,
        borderColor: `${definition.color}3d`,
      }}
      title={definition.name}
    >
      {failed ? (
        <Gamepad2 size={size * 0.48} style={{ color: definition.color }} />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={`https://cdn.simpleicons.org/${definition.icon}/${definition.color.replace("#", "")}`}
          alt={definition.name}
          width={size * 0.54}
          height={size * 0.54}
          loading="lazy"
          onError={() => setFailed(true)}
        />
      )}
    </span>
  );
}

function StatusBadge({ activity }: { activity: GameActivity }) {
  const meta = ACTIVITY_STATUS_META[activity.status];
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1.5 border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide", meta.badge)}>
      <span className={cn("h-1.5 w-1.5 rounded-full", meta.dot, activity.status === "playing" && "animate-pulse")} />
      {meta.label}
    </span>
  );
}

function ActivityCover({ activity }: { activity: GameActivity }) {
  const [step, setStep] = useState(0);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const appId = useMemo(() => {
    const raw = activity.metadata?.appid;
    if (typeof raw === "number") return raw;
    if (typeof raw === "string" && /^\d+$/.test(raw)) return Number(raw);
    return null;
  }, [activity.metadata]);

  const sources = useMemo(() => {
    const list: string[] = [];
    // Capa retrato oficial da Steam quando temos o appid (melhor encaixe no card).
    if (appId) list.push(`https://cdn.cloudflare.steamstatic.com/steam/apps/${appId}/library_600x900.jpg`);
    if (activity.cover_url) list.push(activity.cover_url);
    if (appId) list.push(`https://cdn.cloudflare.steamstatic.com/steam/apps/${appId}/header.jpg`);
    return Array.from(new Set(list));
  }, [activity.cover_url, appId]);

  const src = sources[step];

  // Imagens que falham antes da hidratação não disparam onError; checamos no mount.
  useEffect(() => {
    const img = imgRef.current;
    if (!img || !src) return;
    if (img.complete && img.naturalWidth === 0) {
      setStep((current) => current + 1);
    }
  }, [src]);

  if (!src) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[radial-gradient(circle_at_30%_20%,rgba(180,255,57,0.18),transparent_60%)] text-muted">
        <Gamepad2 size={22} />
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={imgRef}
      src={src}
      alt={activity.game_name}
      loading="lazy"
      onError={() => setStep((current) => current + 1)}
      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
    />
  );
}

function SectionHeading({
  icon: Icon,
  title,
  subtitle,
  right,
}: {
  icon: typeof Activity;
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="flex items-center gap-3">
        <span className="flex h-9 w-9 items-center justify-center border border-primary/25 bg-primary/[0.07] text-primary">
          <Icon size={17} />
        </span>
        <div>
          <h2 className="text-sm font-bold uppercase tracking-[0.18em] text-foreground">{title}</h2>
          {subtitle && <p className="mt-0.5 text-xs text-muted">{subtitle}</p>}
        </div>
      </div>
      {right}
    </div>
  );
}

function Modal({
  title,
  subtitle,
  onClose,
  children,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto border border-border-strong bg-[#101217] shadow-[0_30px_120px_rgba(0,0,0,0.65)] sm:max-w-xl"
      >
        <div className="relative border-b border-border px-5 py-4">
          <div className="absolute inset-x-0 top-0 h-[2px] bg-[linear-gradient(90deg,#b4ff39,transparent)]" />
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold tracking-wide text-foreground">{title}</h2>
              {subtitle && <p className="mt-1 text-xs text-muted">{subtitle}</p>}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-8 w-8 items-center justify-center text-muted transition-colors hover:bg-surface-hover hover:text-foreground"
              aria-label="Fechar"
            >
              <X size={17} />
            </button>
          </div>
        </div>
        <div className="px-5 py-4">{children}</div>
      </div>
    </div>
  );
}

const inputClass =
  "h-10 w-full border border-border bg-[#0d0f13] px-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary/60 focus:ring-2 focus:ring-primary/30";
const labelClass = "block space-y-1.5 text-xs font-semibold uppercase tracking-wider text-muted";

export function ActivitiesClient({
  profileName,
  accounts,
  activities,
  sessions,
  logs,
  stats,
  availability,
  setupMissing,
  loadError,
  initialNotice,
}: Props) {
  const router = useRouter();
  const [statusFilter, setStatusFilter] = useState<ActivityFilter>("all");
  const [platformFilter, setPlatformFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"recent" | "playtime" | "name">("recent");
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<ActivitiesNoticeData | null>(initialNotice);

  const [connectTarget, setConnectTarget] = useState<PlatformDefinition | null>(null);
  const [identifier, setIdentifier] = useState("");
  const [connectError, setConnectError] = useState<string | null>(null);

  const [manualOpen, setManualOpen] = useState(false);
  const [manualError, setManualError] = useState<string | null>(null);
  const [manualForm, setManualForm] = useState({
    platform: "steam",
    gameName: "",
    minutes: "60",
    playedAt: "",
    playingNow: false,
  });

  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(null), 9000);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  const accountByPlatform = useMemo(() => {
    const map = new Map<string, ConnectedAccount>();
    for (const account of accounts) map.set(account.platform, account);
    return map;
  }, [accounts]);

  const connectedCount = accounts.filter((account) => account.status === "connected").length;
  const hasSteam = accounts.some((account) => account.platform === "steam" && account.status === "connected");
  const lastSyncAt = accounts.reduce<string | null>((latest, account) => {
    if (!account.last_sync_at) return latest;
    if (!latest) return account.last_sync_at;
    return new Date(account.last_sync_at) > new Date(latest) ? account.last_sync_at : latest;
  }, null);

  useEffect(() => {
    if (!hasSteam || !availability.steam) return;
    let cancelled = false;
    const timer = window.setInterval(async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const response = await fetch("/api/activities/sync", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ platform: "steam" }),
        });
        if (response.ok && !cancelled) router.refresh();
      } catch {
        // silencioso: o botão manual mostra erros
      }
    }, 180_000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [hasSteam, availability.steam, router]);

  const counts = useMemo(() => {
    const base = { all: activities.length, playing: 0, recent: 0, offline: 0 };
    for (const activity of activities) base[activity.status] += 1;
    return base;
  }, [activities]);

  const platformsInUse = useMemo(() => {
    const ids = new Set(activities.map((activity) => activity.platform));
    return Array.from(ids)
      .map((id) => getPlatform(id))
      .filter((definition): definition is PlatformDefinition => Boolean(definition))
      .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  }, [activities]);

  const filteredActivities = useMemo(() => {
    const term = query.trim().toLowerCase();
    const list = activities.filter((activity) => {
      if (statusFilter !== "all" && activity.status !== statusFilter) return false;
      if (platformFilter !== "all" && activity.platform !== platformFilter) return false;
      if (term && !activity.game_name.toLowerCase().includes(term)) return false;
      return true;
    });
    return list.slice().sort((a, b) => {
      if (sort === "playtime") return (b.playtime_minutes ?? 0) - (a.playtime_minutes ?? 0);
      if (sort === "name") return a.game_name.localeCompare(b.game_name, "pt-BR");
      const aTime = a.last_played_at ? new Date(a.last_played_at).getTime() : 0;
      const bTime = b.last_played_at ? new Date(b.last_played_at).getTime() : 0;
      return bTime - aTime;
    });
  }, [activities, platformFilter, query, sort, statusFilter]);

  async function runSync(platform?: string) {
    if (busy) return;
    setBusy(platform ?? "all");
    try {
      const response = await fetch("/api/activities/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(platform ? { platform } : {}),
      });
      const json = (await response.json().catch(() => ({}))) as {
        error?: string;
        results?: SyncResult[];
        message?: string;
      };
      if (!response.ok) throw new Error(json.error || "Não foi possível sincronizar agora.");

      const results = json.results ?? [];
      if (results.length === 0) {
        setNotice({ type: "info", message: json.message || "Nenhuma conta conectada para sincronizar." });
      } else {
        const errors = results.filter((result) => result.status === "error");
        const partial = results.filter((result) => result.status === "partial");
        const message = [...errors, ...partial, ...results.filter((result) => result.status === "success")]
          .slice(0, 2)
          .map((result) => result.message)
          .join(" ");
        setNotice({
          type: errors.length === results.length ? "error" : errors.length || partial.length ? "info" : "success",
          message,
        });
      }
      router.refresh();
    } catch (error) {
      setNotice({ type: "error", message: error instanceof Error ? error.message : "Erro ao sincronizar." });
    } finally {
      setBusy(null);
    }
  }

  function openConnect(platform: PlatformDefinition) {
    if (platform.support === "discord" || platform.support === "twitch") {
      void startOAuth(platform.support);
      return;
    }
    setConnectTarget(platform);
    setIdentifier(accountByPlatform.get(platform.id)?.platform_user_id ?? "");
    setConnectError(null);
  }

  async function startOAuth(provider: "discord" | "twitch") {
    if (busy) return;
    setBusy(`oauth:${provider}`);
    try {
      const response = await fetch("/api/activities/connect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ platform: provider }),
      });
      const json = (await response.json().catch(() => ({}))) as { authUrl?: string; error?: string };
      if (!response.ok || !json.authUrl) throw new Error(json.error || "OAuth indisponível.");
      window.location.assign(json.authUrl);
    } catch (error) {
      setNotice({ type: "error", message: error instanceof Error ? error.message : "Erro ao iniciar OAuth." });
      setBusy(null);
    }
  }

  async function submitConnect(event: React.FormEvent) {
    event.preventDefault();
    if (!connectTarget || busy) return;
    setConnectError(null);
    setBusy(`connect:${connectTarget.id}`);
    try {
      const response = await fetch("/api/activities/connect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ platform: connectTarget.id, identifier: identifier.trim() }),
      });
      const json = (await response.json().catch(() => ({}))) as {
        error?: string;
        warning?: string;
      };
      if (!response.ok) throw new Error(json.error || "Não foi possível conectar.");

      const target = connectTarget;
      setConnectTarget(null);
      setIdentifier("");
      setNotice({
        type: json.warning ? "info" : "success",
        message: json.warning || `${target.name} conectada. Vínculo salvo com sucesso.`,
      });
      router.refresh();
      if (target.support === "steam") {
        window.setTimeout(() => void runSync("steam"), 400);
      }
    } catch (error) {
      setConnectError(error instanceof Error ? error.message : "Erro ao conectar.");
    } finally {
      setBusy(null);
    }
  }

  async function disconnect(platform: PlatformDefinition) {
    if (busy) return;
    if (!window.confirm(`Desconectar ${platform.name}? O histórico já registrado será mantido.`)) return;
    setBusy(`disconnect:${platform.id}`);
    try {
      const response = await fetch("/api/activities/disconnect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ platform: platform.id }),
      });
      const json = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) throw new Error(json.error || "Erro ao desconectar.");
      setNotice({ type: "success", message: `${platform.name} desconectada. Seu histórico foi preservado.` });
      router.refresh();
    } catch (error) {
      setNotice({ type: "error", message: error instanceof Error ? error.message : "Erro ao desconectar." });
    } finally {
      setBusy(null);
    }
  }

  function openManual() {
    setManualError(null);
    setManualForm({
      platform: platformsInUse[0]?.id ?? "steam",
      gameName: "",
      minutes: "60",
      playedAt: localDateTimeValue(),
      playingNow: false,
    });
    setManualOpen(true);
  }

  async function submitManual(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setManualError(null);
    setBusy("manual");
    try {
      const response = await fetch("/api/activities/manual", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          platform: manualForm.platform,
          gameName: manualForm.gameName,
          minutes: Number(manualForm.minutes),
          playedAt: manualForm.playedAt ? new Date(manualForm.playedAt).toISOString() : new Date().toISOString(),
          playingNow: manualForm.playingNow,
        }),
      });
      const json = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) throw new Error(json.error || "Erro ao registrar a sessão.");
      setManualOpen(false);
      setNotice({ type: "success", message: "Sessão registrada manualmente. Ela já aparece no seu histórico." });
      router.refresh();
    } catch (error) {
      setManualError(error instanceof Error ? error.message : "Erro ao registrar a sessão.");
    } finally {
      setBusy(null);
    }
  }

  const noticeStyles: Record<ActivitiesNoticeData["type"], string> = {
    success: "border-primary/35 bg-primary/[0.08] text-[#ddffa1]",
    error: "border-danger/40 bg-danger/[0.08] text-[#ffb4bc]",
    info: "border-[#8ad7ff]/30 bg-[#8ad7ff]/[0.07] text-[#c6ecff]",
  };
  const noticeIcons = { success: CheckCircle2, error: XCircle, info: ShieldAlert };

  return (
    <div className="space-y-6 pb-4">
      {/* HERO */}
      <section className="relative overflow-hidden border border-border bg-[linear-gradient(120deg,rgba(180,255,57,0.10),rgba(17,18,23,0.94)_38%,rgba(9,9,12,1))] p-5 sm:p-7">
        <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-primary/10 blur-3xl" />
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-40" />
        <div className="relative flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <p className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.28em] text-primary">
              <Radio size={13} className="animate-pulse" /> Central de atividades
            </p>
            <h1 className="display-title mt-2 text-3xl sm:text-4xl">ATIVIDADES</h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
              Acompanhe o que <span className="font-semibold text-foreground">{profileName}</span> está jogando, quanto
              tempo dedicou e de onde vêm os dados. Integrações oficiais quando existem — e registro manual transparente
              quando não existem.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2 text-[11px]">
              <span className="inline-flex items-center gap-1.5 border border-border bg-black/20 px-2.5 py-1 text-muted">
                <Clock3 size={12} /> Último sync:{" "}
                <span className="text-foreground" suppressHydrationWarning>
                  {lastSyncAt ? formatRelative(lastSyncAt) : "nunca"}
                </span>
              </span>
              {hasSteam && availability.steam ? (
                <span className="inline-flex items-center gap-1.5 border border-primary/30 bg-primary/[0.08] px-2.5 py-1 text-[#d7ff8a]">
                  <Zap size={12} /> Steam ao vivo · atualiza a cada 3 min
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 border border-border bg-black/20 px-2.5 py-1 text-muted">
                  <ShieldAlert size={12} /> Sem simulação de dados
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="secondary" onClick={openManual} disabled={Boolean(busy)}>
              <Plus size={16} /> Registrar sessão
            </Button>
            <Button type="button" onClick={() => void runSync()} loading={busy === "all"} disabled={Boolean(busy) && busy !== "all"}>
              <RefreshCw size={16} className={busy === "all" ? "animate-spin" : ""} /> Sincronizar tudo
            </Button>
          </div>
        </div>
      </section>

      {notice && (
        <div className={cn("flex items-start gap-3 border px-4 py-3 text-sm", noticeStyles[notice.type])}>
          {(() => {
            const Icon = noticeIcons[notice.type];
            return <Icon size={17} className="mt-0.5 shrink-0" />;
          })()}
          <p className="flex-1 leading-relaxed">{notice.message}</p>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="shrink-0 opacity-70 transition-opacity hover:opacity-100"
            aria-label="Fechar aviso"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {setupMissing && (
        <div className="border border-warning/40 bg-warning/[0.07] p-5">
          <div className="flex items-start gap-3">
            <Database size={20} className="mt-0.5 shrink-0 text-warning" />
            <div className="min-w-0 space-y-2">
              <h2 className="text-sm font-bold uppercase tracking-wider text-[#ffe08a]">
                Ative as tabelas de Atividades no Supabase
              </h2>
              <p className="text-sm text-muted">
                Esta aba já está pronta no código, mas o banco ainda não tem as tabelas novas. No painel do Supabase,
                abra <span className="text-foreground">SQL Editor</span>, cole o conteúdo do arquivo abaixo e clique em{" "}
                <span className="text-foreground">Run</span>. Depois recarregue esta página.
              </p>
              <code className="inline-block border border-warning/30 bg-black/30 px-2.5 py-1 text-xs text-[#ffe08a]">
                supabase/migrations/0003_activities.sql
              </code>
            </div>
          </div>
        </div>
      )}

      {loadError && !setupMissing && (
        <div className="border border-danger/40 bg-danger/[0.08] px-4 py-3 text-sm text-[#ffb4bc]">
          Não foi possível carregar todas as atividades: {loadError}
        </div>
      )}

      {/* STATS */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {[
          {
            label: "Jogos rastreados",
            value: stats.totalGames.toLocaleString("pt-BR"),
            hint: "no histórico de atividades",
            icon: Gamepad2,
          },
          {
            label: "Tempo total",
            value: formatMinutes(stats.totalMinutes),
            hint: "somando todas as plataformas",
            icon: TimerReset,
          },
          {
            label: "Plataformas conectadas",
            value: `${stats.connectedPlatforms}`,
            hint: `de ${LINKABLE_PLATFORMS.length} com integração oficial`,
            icon: Link2,
          },
          {
            label: "Mais jogado",
            value: stats.mostPlayed?.name ?? "—",
            hint: stats.mostPlayed ? formatMinutes(stats.mostPlayed.minutes) : "nenhum tempo registrado",
            icon: Flame,
            small: true,
          },
          {
            label: "Última atividade",
            value: stats.lastActivityAt ? formatRelative(stats.lastActivityAt) : "—",
            hint: stats.lastActivityAt ? formatDateTime(stats.lastActivityAt) : "conecte ou registre uma sessão",
            icon: History,
            small: true,
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="relative overflow-hidden border border-border bg-[linear-gradient(180deg,#15171c,#0f1115)] p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted">{card.label}</span>
                <span className="flex h-7 w-7 items-center justify-center border border-primary/20 bg-primary/[0.06] text-primary">
                  <Icon size={14} />
                </span>
              </div>
              <p
                className={cn("mt-3 font-bold leading-tight text-foreground", card.small ? "truncate text-lg" : "text-2xl")}
                title={card.value}
                suppressHydrationWarning
              >
                {card.value}
              </p>
              <p className="mt-1 truncate text-[11px] text-muted-foreground" title={card.hint} suppressHydrationWarning>
                {card.hint}
              </p>
            </div>
          );
        })}
      </div>

      {/* CONTAS CONECTADAS */}
      <section className="space-y-4">
        <SectionHeading
          icon={Link2}
          title="Contas conectadas"
          subtitle="Somente integrações oficiais. Plataformas sem API pública usam o registro manual de sessões."
          right={
            <span className="border border-border bg-surface px-2.5 py-1 text-[11px] text-muted">
              <span className="font-semibold text-primary">{connectedCount}</span> conectada{connectedCount === 1 ? "" : "s"}
            </span>
          }
        />

        {accounts.length === 0 && !setupMissing && (
          <EmptyState
            icon={Link2}
            title="Conecte sua primeira plataforma"
            description="A Steam tem sincronização oficial de jogos, horas e sessão atual. Discord e Twitch conectam via OAuth oficial (apenas identidade). Para as demais plataformas, registre sessões manualmente — sempre identificando a origem dos dados."
            action={
              <div className="flex flex-wrap items-center justify-center gap-2">
                <Button type="button" onClick={() => openConnect(LINKABLE_PLATFORMS[0])} disabled={!availability.steam}>
                  <Gamepad2 size={16} /> Conectar Steam
                </Button>
                <Button type="button" variant="outline" onClick={openManual}>
                  <Plus size={16} /> Registrar sessão manual
                </Button>
              </div>
            }
          />
        )}

        {LINKABLE_PLATFORM_CATEGORIES.map((category) => (
          <div key={category.id} className="space-y-2.5">
            <div className="flex items-center gap-3">
              <h3 className="text-[10px] font-bold uppercase tracking-[0.22em] text-muted">{category.label}</h3>
              <span className="h-px flex-1 bg-border" />
              <span className="text-[10px] text-muted-foreground">{category.description}</span>
            </div>
            <div className="grid gap-2.5 md:grid-cols-2 xl:grid-cols-4">
              {LINKABLE_PLATFORMS.filter((platform) => platform.category === category.id).map((platform) => {
                const account = accountByPlatform.get(platform.id);
                const connected = account?.status === "connected";
                const errored = account?.status === "error";
                const oauthProvider = platform.support === "discord" || platform.support === "twitch";
                const oauthConfigured =
                  !oauthProvider ||
                  (platform.support === "discord" ? availability.discord : availability.twitch);
                const actionBusy = busy === `connect:${platform.id}` || busy === `disconnect:${platform.id}` || busy === `oauth:${platform.support}`;

                return (
                  <div
                    key={platform.id}
                    className={cn(
                      "relative overflow-hidden border p-3.5 transition-colors",
                      connected
                        ? "border-primary/25 bg-[linear-gradient(180deg,rgba(180,255,57,0.055),rgba(15,17,21,0.96))]"
                        : "border-border bg-[linear-gradient(180deg,#14161b,#0f1115)] hover:border-border-strong"
                    )}
                  >
                    {connected && <span className="absolute inset-x-0 top-0 h-[2px] bg-primary/70" />}
                    <div className="flex items-start gap-2.5">
                      <PlatformLogo platform={platform.id} size={36} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <h4 className="truncate text-sm font-semibold text-foreground">{platform.name}</h4>
                          {connected && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />}
                          {errored && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-danger" />}
                        </div>
                        <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                          {SUPPORT_LABEL[platform.support]}
                        </p>
                        {account ? (
                          <p className="mt-1 truncate text-xs text-[#d4d7dc]" title={account.platform_username ?? ""}>
                            {account.platform_username || account.platform_user_id || "Conta vinculada"}
                            <span className="block truncate text-[10px] text-muted-foreground" suppressHydrationWarning>
                              {account.last_sync_at ? `Sync ${formatRelative(account.last_sync_at)}` : "Ainda não sincronizado"}
                            </span>
                          </p>
                        ) : (
                          <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-muted">{platform.api}</p>
                        )}
                      </div>
                    </div>

                    {errored && account?.last_error && (
                      <p className="mt-2 line-clamp-2 border border-danger/25 bg-danger/[0.06] px-2 py-1 text-[10px] text-[#ffb4bc]" title={account.last_error}>
                        {account.last_error}
                      </p>
                    )}

                    <div className="mt-3 flex items-center justify-between gap-2">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide",
                          connected ? "text-primary" : errored ? "text-danger" : "text-muted-foreground"
                        )}
                      >
                        <span
                          className={cn(
                            "h-1.5 w-1.5 rounded-full",
                            connected ? "bg-primary" : errored ? "bg-danger" : "bg-muted-foreground/60"
                          )}
                        />
                        {connected ? "Conectado" : errored ? "Erro" : "Não conectado"}
                      </span>

                      <div className="flex items-center gap-1.5">
                        {connected ? (
                          <>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => void runSync(platform.id)}
                              disabled={Boolean(busy)}
                              title={`Sincronizar ${platform.name}`}
                            >
                              <RefreshCw size={13} className={busy === platform.id ? "animate-spin" : ""} /> Sync
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => void disconnect(platform)}
                              disabled={Boolean(busy)}
                              title={`Desconectar ${platform.name}`}
                              className="text-[#ff9aa3] hover:bg-danger/10 hover:text-[#ffb4bc]"
                            >
                              <Unplug size={13} />
                            </Button>
                          </>
                        ) : (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => openConnect(platform)}
                            disabled={
                              Boolean(busy) ||
                              setupMissing ||
                              !oauthConfigured ||
                              (platform.support === "steam" && !availability.steam)
                            }
                            loading={actionBusy}
                            title={
                              setupMissing
                                ? "Rode supabase/migrations/0003_activities.sql no Supabase"
                                : platform.support === "steam" && !availability.steam
                                  ? "Defina STEAM_API_KEY no servidor"
                                  : !oauthConfigured
                                    ? `Defina ${platform.support === "discord" ? "DISCORD_CLIENT_ID/SECRET" : "TWITCH_CLIENT_ID/SECRET"} no servidor`
                                    : undefined
                            }
                          >
                            <Plus size={13} />
                            Conectar
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </section>

      {/* ATIVIDADES */}
      <section className="space-y-4">
        <SectionHeading
          icon={Activity}
          title="Histórico de atividades"
          subtitle="Jogando agora, recentes e histórico completo, com filtros por plataforma e tempo."
          right={
            <span className="inline-flex items-center gap-1.5 border border-border bg-surface px-2.5 py-1 text-[11px] text-muted">
              <Activity size={12} /> {filteredActivities.length} de {activities.length}
            </span>
          }
        />

        <div className="flex flex-col gap-3 border border-border bg-[#101217] p-3 xl:flex-row xl:items-center">
          <div className="flex flex-wrap gap-1.5">
            {ACTIVITY_FILTERS.map((filter) => (
              <button
                key={filter.id}
                type="button"
                onClick={() => setStatusFilter(filter.id)}
                className={cn(
                  "inline-flex items-center gap-2 border px-3 py-1.5 text-xs font-semibold transition-colors",
                  statusFilter === filter.id
                    ? "border-primary bg-primary text-[#111]"
                    : "border-border bg-surface text-muted hover:border-border-strong hover:text-foreground"
                )}
              >
                {filter.label}
                <span className={cn("text-[10px]", statusFilter === filter.id ? "text-[#111]/70" : "text-muted-foreground")}>
                  {counts[filter.id]}
                </span>
              </button>
            ))}
          </div>

          <div className="flex flex-1 flex-wrap items-center gap-2 xl:justify-end">
            <div className="relative min-w-[170px] flex-1 xl:max-w-[260px]">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Buscar jogo..."
                className="h-9 w-full border border-border bg-[#0c0e12] pl-8 pr-3 text-xs text-foreground outline-none placeholder:text-muted-foreground focus:border-primary/50 focus:ring-2 focus:ring-primary/25"
              />
            </div>
            <select
              value={platformFilter}
              onChange={(event) => setPlatformFilter(event.target.value)}
              className="h-9 border border-border bg-[#0c0e12] px-2.5 text-xs text-foreground outline-none focus:border-primary/50"
              aria-label="Filtrar por plataforma"
            >
              <option value="all">Todas as plataformas</option>
              {platformsInUse.map((platform) => (
                <option key={platform.id} value={platform.id}>
                  {platform.name}
                </option>
              ))}
            </select>
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value as typeof sort)}
              className="h-9 border border-border bg-[#0c0e12] px-2.5 text-xs text-foreground outline-none focus:border-primary/50"
              aria-label="Ordenar atividades"
            >
              <option value="recent">Mais recentes</option>
              <option value="playtime">Mais jogados</option>
              <option value="name">Nome (A-Z)</option>
            </select>
          </div>
        </div>

        {filteredActivities.length === 0 ? (
          <EmptyState
            icon={Activity}
            title={activities.length === 0 ? "Nenhuma atividade ainda" : "Nenhum jogo com esses filtros"}
            description={
              activities.length === 0
                ? "Conecte a Steam para sincronizar automaticamente ou registre uma sessão manual para começar seu histórico."
                : "Ajuste o status, a plataforma ou a busca para ver outros jogos."
            }
            action={
              activities.length === 0 ? (
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <Button type="button" variant="outline" onClick={openManual}>
                    <Plus size={16} /> Registrar sessão
                  </Button>
                  <Button type="button" onClick={() => void runSync()} disabled={Boolean(busy)}>
                    <RefreshCw size={16} /> Sincronizar
                  </Button>
                </div>
              ) : undefined
            }
          />
        ) : (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {filteredActivities.map((activity) => {
              const definition = getPlatform(activity.platform);
              return (
                <article
                  key={activity.id}
                  className={cn(
                    "group relative overflow-hidden border bg-[linear-gradient(180deg,#14161b,#0f1115)] transition-colors",
                    activity.status === "playing" ? "border-primary/35" : "border-border hover:border-border-strong"
                  )}
                >
                  {activity.status === "playing" && (
                    <span className="absolute inset-x-0 top-0 h-[2px] bg-primary shadow-[0_0_18px_rgba(180,255,57,0.6)]" />
                  )}
                  <div className="flex gap-3 p-3">
                    <div className="relative h-[92px] w-[68px] shrink-0 overflow-hidden border border-border/70 bg-[#181b21]">
                      <ActivityCover activity={activity} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="line-clamp-2 text-sm font-semibold leading-tight text-foreground" title={activity.game_name}>
                          {activity.game_name}
                        </h3>
                        <StatusBadge activity={activity} />
                      </div>

                      <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-muted">
                        <PlatformLogo platform={activity.platform} size={16} />
                        <span className="truncate">{definition?.name ?? activity.platform}</span>
                        <span className="text-muted-foreground">·</span>
                        <span className={cn("text-[10px] uppercase tracking-wide", activity.source === "manual" ? "text-[#ffcc4d]" : "text-muted-foreground")}>
                          {activity.source === "manual" ? "manual" : activity.source === "api" ? "api" : "importado"}
                        </span>
                      </div>

                      <div className="mt-2.5 grid grid-cols-2 gap-x-2 gap-y-1 text-[11px] text-[#c9cdd4]">
                        <span className="inline-flex items-center gap-1.5" title="Tempo total registrado">
                          <Clock3 size={12} className="text-primary/80" /> {formatMinutes(activity.playtime_minutes)}
                        </span>
                        <span className="inline-flex items-center gap-1.5" title="Última vez jogado" suppressHydrationWarning>
                          <History size={12} className="text-muted-foreground" /> {formatRelative(activity.last_played_at)}
                        </span>
                        {activity.achievements_count != null && (
                          <span className="inline-flex items-center gap-1.5" title="Conquistas">
                            <Trophy size={12} className="text-[#ffcc4d]" /> {activity.achievements_count} conquistas
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* SESSÕES + LOGS */}
      <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        <section className="border border-border bg-[#101217]">
          <div className="border-b border-border px-4 py-3">
            <SectionHeading icon={TimerReset} title="Sessões recentes" subtitle="Histórico de tempo de jogo por sessão." />
          </div>
          {sessions.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-muted">
              Nenhuma sessão registrada ainda. Sessões da Steam aparecem conforme a sincronização detecta o jogo aberto.
            </p>
          ) : (
            <div className="max-h-[360px] divide-y divide-border/70 overflow-y-auto">
              {sessions.map((session) => (
                <div key={session.id} className="flex items-center gap-3 px-4 py-2.5">
                  <PlatformLogo platform={session.platform} size={22} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-foreground">{session.game_name}</p>
                    <p className="text-[10px] text-muted" suppressHydrationWarning>
                      {formatRelative(session.started_at)} · {platformName(session.platform)}
                      {session.source === "manual" && <span className="ml-1 text-[#ffcc4d]">manual</span>}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-semibold text-foreground">{formatDuration(session.duration_minutes)}</p>
                    <p className="text-[10px] text-muted-foreground" suppressHydrationWarning>
                      {session.ended_at ? formatDateTime(session.ended_at) : "em andamento"}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="border border-border bg-[#101217]">
          <div className="border-b border-border px-4 py-3">
            <SectionHeading icon={RefreshCw} title="Últimas sincronizações" subtitle="Transparência do que a API entregou." />
          </div>
          {logs.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-muted">Nenhuma sincronização executada ainda.</p>
          ) : (
            <div className="max-h-[360px] divide-y divide-border/70 overflow-y-auto">
              {logs.map((log) => {
                const tone =
                  log.status === "success"
                    ? "text-primary"
                    : log.status === "partial"
                      ? "text-[#ffcc4d]"
                      : "text-danger";
                const Icon = log.status === "success" ? CheckCircle2 : log.status === "partial" ? AlertTriangle : XCircle;
                return (
                  <div key={log.id} className="flex items-start gap-2.5 px-4 py-2.5">
                    <Icon size={14} className={cn("mt-0.5 shrink-0", tone)} />
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-semibold text-foreground">
                        {platformName(log.platform)}
                        <span className="ml-1.5 font-normal text-muted" suppressHydrationWarning>
                          {formatRelative(log.synced_at)}
                        </span>
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-muted">{log.message || "—"}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* MODAL CONECTAR / VINCULAR */}
      {connectTarget && (
        <Modal
          title={`${connectTarget.support === "manual" ? "Vincular" : "Conectar"} ${connectTarget.name}`}
          subtitle={
            connectTarget.support === "manual"
              ? "Vínculo manual — sem API pública de histórico"
              : "Sincronização oficial pela API da Steam"
          }
          onClose={() => {
            if (!busy) setConnectTarget(null);
          }}
        >
          <div className="mb-4 flex items-start gap-3">
            <PlatformLogo platform={connectTarget.id} size={44} />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground">{connectTarget.name}</p>
              <p className="text-[11px] uppercase tracking-wider text-muted-foreground">{connectTarget.api}</p>
            </div>
          </div>

          <div className="mb-4 border border-[#ffcc4d]/25 bg-[#ffcc4d]/[0.05] p-3">
            <p className="flex items-start gap-2 text-xs leading-relaxed text-[#ffe08a]">
              <ShieldAlert size={15} className="mt-0.5 shrink-0" />
              {connectTarget.limitations}
            </p>
            {connectTarget.docsUrl && (
              <a
                href={connectTarget.docsUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[#ffe08a] underline decoration-[#ffcc4d]/40 underline-offset-2 hover:text-white"
              >
                Documentação oficial <ExternalLink size={11} />
              </a>
            )}
          </div>

          <form onSubmit={submitConnect} className="space-y-4">
            <label className={labelClass}>
              {connectTarget.support === "steam" ? "SteamID64 ou link do perfil" : "Identificador da conta"}
              <input
                value={identifier}
                onChange={(event) => setIdentifier(event.target.value)}
                className={inputClass}
                placeholder={
                  connectTarget.support === "steam"
                    ? "76561198000000000 ou steamcommunity.com/id/seu-nome"
                    : "Nome de usuário, ID ou gamertag"
                }
                required
                autoFocus
              />
              <span className="block text-[11px] font-normal normal-case tracking-normal text-muted">
                {connectTarget.connectHint}
              </span>
            </label>

            {connectError && (
              <p className="border border-danger/30 bg-danger/[0.07] px-3 py-2 text-xs leading-relaxed text-[#ffb4bc]">
                {connectError}
              </p>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <Button type="button" variant="ghost" onClick={() => setConnectTarget(null)} disabled={Boolean(busy)}>
                Cancelar
              </Button>
              <Button type="submit" loading={busy === `connect:${connectTarget.id}`} disabled={Boolean(busy) && busy !== `connect:${connectTarget.id}`}>
                {connectTarget.support === "manual" ? "Salvar vínculo" : "Conectar e sincronizar"}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* MODAL SESSÃO MANUAL */}
      {manualOpen && (
        <Modal
          title="Registrar sessão manual"
          subtitle="Alternativa transparente para plataformas sem API pública."
          onClose={() => {
            if (!busy) setManualOpen(false);
          }}
        >
          <form onSubmit={submitManual} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className={labelClass}>
                Plataforma
                <select
                  value={manualForm.platform}
                  onChange={(event) => setManualForm((form) => ({ ...form, platform: event.target.value }))}
                  className={inputClass}
                  required
                >
                  {PLATFORMS.map((platform) => (
                    <option key={platform.id} value={platform.id}>
                      {platform.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className={labelClass}>
                Duração (minutos)
                <input
                  type="number"
                  min={1}
                  max={2880}
                  step={1}
                  value={manualForm.minutes}
                  onChange={(event) => setManualForm((form) => ({ ...form, minutes: event.target.value }))}
                  className={inputClass}
                  required
                />
              </label>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[30, 60, 90, 120, 180].map((minutes) => (
                <button
                  key={minutes}
                  type="button"
                  onClick={() => setManualForm((form) => ({ ...form, minutes: String(minutes) }))}
                  className={cn(
                    "border px-2.5 py-1 text-[11px] font-semibold transition-colors",
                    manualForm.minutes === String(minutes)
                      ? "border-primary bg-primary text-[#111]"
                      : "border-border bg-surface text-muted hover:border-border-strong hover:text-foreground"
                  )}
                >
                  {formatDuration(minutes)}
                </button>
              ))}
            </div>

            <label className={labelClass}>
              Nome do jogo
              <input
                value={manualForm.gameName}
                onChange={(event) => setManualForm((form) => ({ ...form, gameName: event.target.value }))}
                className={inputClass}
                placeholder="Ex.: Elden Ring"
                maxLength={140}
                required
              />
            </label>

            <label className={labelClass}>
              Quando você jogou
              <input
                type="datetime-local"
                value={manualForm.playedAt}
                onChange={(event) => setManualForm((form) => ({ ...form, playedAt: event.target.value }))}
                className={inputClass}
                required
              />
            </label>

            <label className="flex cursor-pointer items-start gap-2.5 border border-border bg-surface/60 p-3">
              <input
                type="checkbox"
                checked={manualForm.playingNow}
                onChange={(event) => setManualForm((form) => ({ ...form, playingNow: event.target.checked }))}
                className="mt-0.5 h-4 w-4 accent-[#b4ff39]"
              />
              <span className="text-xs leading-relaxed text-[#d4d7dc]">
                Estou jogando agora
                <span className="block text-[11px] text-muted">
                  A sessão fica em andamento até você registrar outra atividade.
                </span>
              </span>
            </label>

            <p className="flex items-start gap-2 text-[11px] leading-relaxed text-muted">
              <ShieldAlert size={14} className="mt-0.5 shrink-0 text-[#ffcc4d]" />
              Sessões manuais ficam marcadas como <span className="text-[#ffcc4d]">manual</span> e não são atribuídas a
              nenhuma API. Você pode registrar quantas quiser.
            </p>

            {manualError && (
              <p className="border border-danger/30 bg-danger/[0.07] px-3 py-2 text-xs leading-relaxed text-[#ffb4bc]">
                {manualError}
              </p>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <Button type="button" variant="ghost" onClick={() => setManualOpen(false)} disabled={Boolean(busy)}>
                Cancelar
              </Button>
              <Button type="submit" loading={busy === "manual"} disabled={Boolean(busy) && busy !== "manual"}>
                <Plus size={15} /> Registrar sessão
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
