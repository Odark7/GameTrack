import type { Metadata } from "next";
import Link from "next/link";
import { getCurrentProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { UserGame, Post } from "@/types/database";
import { GAME_STATUS, type GameStatus } from "@/lib/constants";
import { Gamepad2, Clock, Star, ArrowRight, Library, Trophy, CalendarDays, Plus, Compass, Flame } from "lucide-react";
import { formatRelative } from "@/lib/utils";
import { popularGames, mapIgdbToGame } from "@/lib/igdb";
import { getSetupStatus } from "@/lib/setup";

export const metadata: Metadata = { title: "Início" };

export default async function HomePage() {
  const profile = await getCurrentProfile();
  let recentGames: (Partial<UserGame> & { game?: { id: number; name: string; cover_url: string | null } | null })[] = [];
  let statsRows: { status: string }[] = [];
  let feed: Array<Pick<Post, "id" | "content" | "type" | "created_at"> & { profile?: { username: string | null; display_name: string | null; avatar_url: string | null } | null; game?: { name: string } | null }> = [];
  let completedThisYear = 0;
  const currentYear = new Date().getFullYear();

  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const userId = profile?.id;
    const yearStart = `${currentYear}-01-01`;
    const yearEnd = `${currentYear}-12-31`;
    const [recentRes, statsRes, feedRes, yearRes] = await Promise.all([
      userId
        ? supabase
            .from("user_games")
            .select("id, status, rating, updated_at, game:games(id,name,cover_url)")
            .eq("user_id", userId)
            .order("updated_at", { ascending: false })
            .limit(6)
        : Promise.resolve({ data: [] as unknown[] }),
      userId
        ? supabase.from("user_games").select("status").eq("user_id", userId)
        : Promise.resolve({ data: [] as unknown[] }),
      supabase
        .from("posts")
        .select("id, content, type, created_at, profile:profiles(username,display_name,avatar_url), game:games(name)")
        .order("created_at", { ascending: false })
        .limit(5),
      userId
        ? supabase
            .from("user_games")
            .select("id", { count: "exact", head: true })
            .eq("user_id", userId)
            .eq("status", "completed")
            .gte("finished_at", yearStart)
            .lte("finished_at", yearEnd)
        : Promise.resolve({ count: 0 }),
    ]);
    recentGames = (recentRes.data as unknown as typeof recentGames) || [];
    statsRows = (statsRes.data as { status: string }[]) || [];
    feed = (feedRes.data as unknown as typeof feed) || [];
    completedThisYear = (yearRes as { count?: number | null }).count || 0;
  }

  const stats = { playing: 0, completed: 0, dropped: 0, want_to_play: 0 } as Record<GameStatus, number>;
  statsRows.forEach((r) => { if (r.status in stats) stats[r.status as GameStatus]++; });
  const total = Object.values(stats).reduce((a, b) => a + b, 0);

  let trending: { id: number; name: string; cover_url?: string | null; rating?: number | null }[] = [];
  let igdbError: string | null = null;
  try {
    const raw = await popularGames(12);
    trending = raw.map(mapIgdbToGame).map((g) => ({ id: g.id, name: g.name, cover_url: g.cover_url, rating: g.rating }));
  } catch (e) {
    igdbError = e instanceof Error ? e.message : "Falha ao carregar IGDB.";
    trending = [];
  }

  const heroCovers = trending.filter((g) => g.cover_url).slice(0, 5);
  const username = profile?.username;
  const setup = getSetupStatus();

  return (
    <div className="space-y-8">
      {(!setup.supabase || !setup.igdb) && (
        <section className="border border-primary/25 bg-[linear-gradient(135deg,rgba(180,255,57,0.10),rgba(19,20,25,0.98)_45%,#101114)] p-5 sm:p-6">
          <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">
            <div>
              <p className="text-[10px] font-bold tracking-[0.22em] uppercase text-primary mb-2">Configuração necessária</p>
              <h2 className="text-2xl font-bold display-title tracking-tight">CONECTE AS INTEGRAÇÕES PARA FICAR 100% REAL</h2>
              <p className="mt-2 text-sm text-muted max-w-3xl">
                A UI já está pronta, mas sem as chaves o app mostra placeholders (como no seu print). Configure abaixo para carregar capas reais da IGDB e salvar dados no Supabase.
              </p>
            </div>
            <div className="text-xs text-muted-foreground border border-border bg-black/20 px-3 py-2">
              Arquivo: <code className="text-primary/90">.env.local</code> (criado a partir do <code>.env.example</code>)
            </div>
          </div>

          <div className="mt-5 grid gap-3 md:grid-cols-2">
            <div className={`border p-4 ${setup.supabase ? "border-primary/30 bg-primary/5" : "border-[#ffcc4d]/30 bg-[#ffcc4d]/5"}`}>
              <p className={`text-[10px] font-bold tracking-[0.18em] uppercase ${setup.supabase ? "text-primary" : "text-[#ffcc4d]"}`}>
                {setup.supabase ? "Supabase configurado" : "Supabase faltando"}
              </p>
              <p className="mt-2 text-sm text-[#d4d7dd]">Salva login, perfis, biblioteca, posts e o histórico da moldura de jogos zerados por ano.</p>
              <p className="mt-2 text-xs text-muted">Preencha: <code>NEXT_PUBLIC_SUPABASE_URL</code> e <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code>. Depois rode as migrations em <code>supabase/migrations</code>.</p>
            </div>
            <div className={`border p-4 ${setup.igdb ? "border-primary/30 bg-primary/5" : "border-[#ffcc4d]/30 bg-[#ffcc4d]/5"}`}>
              <p className={`text-[10px] font-bold tracking-[0.18em] uppercase ${setup.igdb ? "text-primary" : "text-[#ffcc4d]"}`}>
                {setup.igdb ? "IGDB configurado" : "IGDB faltando"}
              </p>
              <p className="mt-2 text-sm text-[#d4d7dd]">Traz capas, busca e dados reais dos jogos (em vez dos placeholders).</p>
              <p className="mt-2 text-xs text-muted">Preencha: <code>IGDB_CLIENT_ID</code> e <code>IGDB_CLIENT_SECRET</code> (Twitch/IGDB).</p>
              {igdbError && !setup.igdb && <p className="mt-2 text-xs text-[#ffcf86]">Status: {igdbError}</p>}
            </div>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">Depois de salvar o <code>.env.local</code>, reinicie o servidor (<code>npm run dev</code>) e dê Ctrl+F5.</p>
        </section>
      )}
      {/* HERO */}
      <section className="relative overflow-hidden border border-primary/20 bg-[#0d0e11] min-h-[340px]">
        <div className="absolute inset-0">
          {heroCovers[0]?.cover_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={heroCovers[0].cover_url} alt="" className="absolute right-0 top-0 h-full w-[55%] object-cover object-top opacity-35 hidden md:block" />
          ) : null}
          <div className="absolute inset-0 bg-[linear-gradient(100deg,#0a0b0d_0%,#0a0b0d_42%,rgba(10,11,13,0.82)_62%,rgba(10,11,13,0.35)_100%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_50%_80%_at_80%_20%,rgba(180,255,57,0.16),transparent_60%)]" />
          <div className="absolute inset-0 bg-grid opacity-35" />
          <div className="absolute left-0 top-0 bottom-0 w-[4px] bg-primary shadow-[0_0_24px_rgba(180,255,57,0.7)]" />
          <div className="absolute top-0 left-0 w-48 h-[2px] bg-primary/80" />
          <div className="absolute bottom-0 left-0 w-48 h-[2px] bg-primary/20" />
        </div>

        <div className="relative grid lg:grid-cols-[1.1fr_0.9fr] gap-6 p-6 sm:p-8 lg:p-10 items-end min-h-[340px]">
          <div className="max-w-2xl">
            <div className="flex items-center gap-3 mb-6">
              <span className="inline-flex items-center gap-2 border border-primary/35 bg-primary/10 px-3 py-1.5 text-[10px] font-bold tracking-[0.24em] uppercase text-primary">
                <span className="h-1.5 w-1.5 bg-primary shadow-[0_0_10px_#b4ff39]" />
                Painel do jogador
              </span>
              <span className="h-px w-10 bg-primary/30 hidden sm:block" />
              <span className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground hidden sm:block">GameTrack // {currentYear}</span>
            </div>

            <p className="text-xs sm:text-sm font-semibold tracking-[0.28em] uppercase text-muted mb-3">Bem-vindo de volta</p>
            <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold tracking-tight display-title leading-[0.88]">
              <span className="text-primary drop-shadow-[0_0_30px_rgba(180,255,57,0.12)]">{(profile?.display_name || profile?.username || "Jogador")}</span>
            </h1>
            <p className="mt-6 text-sm sm:text-base text-[#c4c8cf] max-w-lg leading-relaxed">
              Sua central gamer. Organize sua biblioteca, registre jogos zerados e acompanhe sua jornada — tudo no seu ritmo.
            </p>

            {!profile?.profile_completed && (
              <div className="mt-5 inline-flex items-center gap-3 border border-[#ffcc4d]/30 bg-[#ffcc4d]/8 px-4 py-2.5 text-sm text-[#ffdf8a]">
                <span className="h-2 w-2 bg-[#ffcc4d]" />
                Seu perfil ainda não foi concluído.{" "}
                <Link href="/onboarding" className="underline font-semibold hover:text-white">Concluir agora</Link>
              </div>
            )}

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/explorar" className="inline-flex h-12 items-center gap-2 bg-primary px-7 text-sm font-bold tracking-wide text-[#111] hover:bg-primary-hover transition-colors [clip-path:polygon(12px_0,100%_0,100%_calc(100%-12px),calc(100%-12px)_100%,0_100%,0_12px)] shadow-[0_0_0_1px_rgba(180,255,57,0.35),0_12px_32px_rgba(180,255,57,0.14)]">
                <Plus size={16} /> Adicionar jogo
              </Link>
              <Link href={username ? `/perfil/${username}?tab=ano&year=${currentYear}` : "/biblioteca"} className="inline-flex h-12 items-center gap-2 border border-border-strong bg-black/20 px-7 text-sm font-bold tracking-wide text-foreground hover:border-primary/50 hover:text-primary transition-colors [clip-path:polygon(12px_0,100%_0,100%_calc(100%-12px),calc(100%-12px)_100%,0_100%,0_12px)]">
                <Trophy size={16} /> Moldura {currentYear}
              </Link>
            </div>
          </div>

          <div className="hidden lg:flex items-end justify-end gap-3 pb-2">
            {(heroCovers.length > 0
              ? heroCovers.slice(0, 4)
              : [
                  { id: "p1", name: "Elden Ring", cover_url: null, accent: "#b4ff39" },
                  { id: "p2", name: "Hades II", cover_url: null, accent: "#8ad7ff" },
                  { id: "p3", name: "Baldur's Gate 3", cover_url: null, accent: "#ffcc4d" },
                  { id: "p4", name: "Cyberpunk 2077", cover_url: null, accent: "#ff6a7a" },
                ] as {id:string|number; name:string; cover_url:string|null; accent?:string}[]
            ).map((g, i) => {
              const accents = ["#b4ff39", "#8ad7ff", "#ffcc4d", "#ff6a7a"];
              const accent = (g as {accent?:string}).accent || accents[i % accents.length];
              return (
              <div
                key={g.id}
                className="relative shrink-0 overflow-hidden border border-white/10 bg-[#1a1b20] shadow-2xl"
                style={{
                  width: i === 1 ? 155 : 118,
                  height: i === 1 ? 220 : 170,
                  transform: `translateY(${i === 1 ? -18 : (i % 2 === 0 ? 0 : -10)}px) rotate(${(i - 1.5) * 3.5}deg)`,
                  opacity: i === 1 ? 1 : 0.82,
                  zIndex: i === 1 ? 2 : 1,
                }}
              >
                {g.cover_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={g.cover_url} alt="" className="h-full w-full object-cover" />
                ) : (
                  <div className="h-full w-full bg-[linear-gradient(180deg,#1a1d18_0%,#111316_100%)]">
                    <div className="absolute inset-0 opacity-40" style={{ backgroundImage: "linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)", backgroundSize: "18px 18px" }} />
                    <div className="absolute inset-0" style={{ background: `radial-gradient(circle at 50% 25%, ${accent}22, transparent 62%)` }} />
                    <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
                      <span className="text-[9px] font-bold tracking-[0.18em] uppercase" style={{ color: accent }}>GAME</span>
                      <span className="h-1.5 w-1.5" style={{ backgroundColor: accent, boxShadow: `0 0 8px ${accent}` }} />
                    </div>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="h-12 w-12 border flex items-center justify-center" style={{ borderColor: accent + "55", color: accent }}>
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><line x1="6" x2="10" y1="11" y2="11"/><line x1="8" x2="8" y1="9" y2="13"/><line x1="15" x2="15.01" y1="12" y2="12"/><line x1="18" x2="18.01" y1="10" y2="10"/><path d="M17.32 5H6.68a4 4 0 0 0-3.978 3.59c-.006.052-.01.101-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258-.007-.05-.011-.1-.017-.151A4 4 0 0 0 17.32 5z"/></svg>
                      </div>
                    </div>
                    <div className="absolute inset-x-3 bottom-3">
                      <p className="text-[10px] font-bold tracking-[0.12em] uppercase text-white/85 leading-tight line-clamp-2">{g.name || "Seu jogo"}</p>
                      <div className="mt-2 h-[2px]" style={{ backgroundColor: accent + "66" }} />
                    </div>
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
                {i === 1 && <div className="absolute inset-0 ring-1 ring-primary/35" />}
                {i === 1 && <div className="absolute top-0 left-0 right-0 h-[2px] bg-primary" />}
              </div>
            );})}
          </div>
        </div>

        <div className="relative border-t border-border/80 bg-black/25 px-6 sm:px-8 lg:px-10 py-4 flex flex-wrap gap-x-8 gap-y-3">
          <div className="flex items-center gap-3">
            <span className="text-2xl font-bold display-title text-primary">{total}</span>
            <span className="text-[10px] font-bold tracking-[0.18em] uppercase text-muted leading-tight">Jogos na<br/>coleção</span>
          </div>
          <div className="w-px h-8 bg-border hidden sm:block" />
          <div className="flex items-center gap-3">
            <span className="text-2xl font-bold display-title text-foreground">{stats.completed}</span>
            <span className="text-[10px] font-bold tracking-[0.18em] uppercase text-muted leading-tight">Zerados<br/>total</span>
          </div>
          <div className="w-px h-8 bg-border hidden sm:block" />
          <div className="flex items-center gap-3">
            <span className="text-2xl font-bold display-title text-[#8ad7ff]">{stats.playing}</span>
            <span className="text-[10px] font-bold tracking-[0.18em] uppercase text-muted leading-tight">Jogando<br/>agora</span>
          </div>
          <div className="w-px h-8 bg-border hidden sm:block" />
          <div className="flex items-center gap-3">
            <span className="text-2xl font-bold display-title text-[#ffcc4d]">{completedThisYear}</span>
            <span className="text-[10px] font-bold tracking-[0.18em] uppercase text-muted leading-tight">Zerados em<br/>{currentYear}</span>
          </div>
        </div>
      </section>

      {/* STATS */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-[10px] font-bold tracking-[0.22em] uppercase text-primary mb-1">Visão geral</p>
            <h2 className="text-xl font-bold display-title tracking-tight">Sua biblioteca</h2>
          </div>
          <Link href="/biblioteca" className="text-sm text-primary hover:text-primary-hover inline-flex items-center gap-1 font-semibold">
            Ver tudo <ArrowRight size={14} />
          </Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {([
            { key: "completed", label: "Zerados", color: "#b4ff39", icon: Trophy },
            { key: "playing", label: "Jogando", color: "#8ad7ff", icon: Gamepad2 },
            { key: "want_to_play", label: "Quero jogar", color: "#ffcc4d", icon: Clock },
            { key: "dropped", label: "Dropados", color: "#ff6a7a", icon: Flame },
          ] as const).map((s) => {
            const Icon = s.icon;
            const pct = total > 0 ? Math.round((stats[s.key] / total) * 100) : 0;
            return (
              <Link key={s.key} href={`/biblioteca?status=${s.key}`} className="group relative overflow-hidden border border-border bg-[#131419] p-5 hover:border-primary/35 transition-all duration-200">
                <div className="absolute top-0 left-0 h-full w-[3px]" style={{ backgroundColor: s.color, boxShadow: `0 0 14px ${s.color}66` }} />
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-[11px] font-bold tracking-[0.2em] uppercase text-muted block">{s.label}</span>
                    <p className="mt-3 text-4xl font-bold tracking-tight display-title text-foreground">{stats[s.key]}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{pct}% da coleção</p>
                  </div>
                  <div className="h-10 w-10 flex items-center justify-center border border-border bg-black/20 text-muted group-hover:text-foreground transition-colors" style={{ color: s.color }}>
                    <Icon size={18} />
                  </div>
                </div>
                <div className="mt-4 h-[3px] w-full bg-[#1f2229] overflow-hidden">
                  <div className="h-full transition-all" style={{ width: `${total > 0 ? Math.max(6, pct) : 6}%`, backgroundColor: s.color, boxShadow: `0 0 10px ${s.color}88` }} />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* YEAR FRAME CTA */}
      <section className="relative overflow-hidden border border-primary/20 bg-[linear-gradient(135deg,rgba(180,255,57,0.10),rgba(19,20,25,0.98)_40%,#101114)] p-6 sm:p-7">
        <div className="absolute -right-6 -bottom-6 text-[120px] font-bold display-title text-white/[0.03] leading-none select-none">{currentYear}</div>
        <div className="relative flex flex-col md:flex-row md:items-center md:justify-between gap-5">
          <div className="flex items-start gap-4">
            <div className="h-12 w-12 shrink-0 flex items-center justify-center bg-primary/10 border border-primary/25 text-primary">
              <CalendarDays size={22} />
            </div>
            <div>
              <p className="text-[10px] font-bold tracking-[0.22em] uppercase text-primary mb-1">Moldura do ano</p>
              <h2 className="text-2xl sm:text-3xl font-bold display-title tracking-tight">
                ZERADOS EM <span className="text-primary">{currentYear}</span>
              </h2>
              <p className="mt-2 text-sm text-muted max-w-2xl">
                Você zerou <span className="text-foreground font-semibold">{completedThisYear} {completedThisYear === 1 ? "jogo" : "jogos"}</span> este ano.
                A moldura guarda seu histórico por ano — em 1º de janeiro começa uma nova, sem apagar as anteriores.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            {username && (
              <Link href={`/perfil/${username}?tab=ano&year=${currentYear}`} className="inline-flex h-11 items-center gap-2 border border-primary/40 bg-primary/10 px-5 text-sm font-bold tracking-wide text-primary hover:bg-primary/15 transition-colors [clip-path:polygon(10px_0,100%_0,100%_calc(100%-10px),calc(100%-10px)_100%,0_100%,0_10px)]">
                <Trophy size={16} /> Ver minha moldura
              </Link>
            )}
          </div>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.45fr_1fr]">
        {/* RECENT */}
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-border bg-[#141519]">
            <div>
              <p className="text-[10px] font-bold tracking-[0.2em] uppercase text-primary mb-1">Biblioteca</p>
              <h2 className="font-bold display-title text-xl tracking-tight">Atividade recente</h2>
            </div>
            <Link href="/biblioteca" className="text-sm text-primary hover:text-primary-hover inline-flex items-center gap-1 font-semibold">Ver tudo <ArrowRight size={14} /></Link>
          </div>
          <div className="p-4 sm:p-5">
            {recentGames.length === 0 ? (
              <div className="relative overflow-hidden border border-dashed border-border bg-[linear-gradient(180deg,#101114,#0d0e11)] p-6 sm:p-8">
                <div className="absolute inset-0 bg-grid opacity-30 pointer-events-none" />
                <div className="absolute right-4 top-4 text-primary/10"><Gamepad2 size={120} /></div>
                <div className="relative max-w-md">
                  <p className="text-[10px] font-bold tracking-[0.22em] uppercase text-primary mb-2">Comece sua coleção</p>
                  <p className="font-bold display-title text-2xl leading-tight">SUA BIBLIOTECA<br /><span className="text-primary">ESTÁ VAZIA</span></p>
                  <p className="mt-3 text-sm text-muted leading-relaxed">Adicione os jogos que você está jogando, já zerou ou quer jogar. Eles aparecem aqui com status, nota e progresso.</p>
                  <div className="mt-5 flex flex-wrap gap-3">
                    <Link href="/explorar" className="inline-flex h-10 items-center gap-2 bg-primary px-5 text-sm font-bold text-[#111] hover:bg-primary-hover [clip-path:polygon(10px_0,100%_0,100%_calc(100%-10px),calc(100%-10px)_100%,0_100%,0_10px)]">
                      <Compass size={15} /> Explorar jogos
                    </Link>
                    <Link href="/explorar?q=Elden+Ring" className="inline-flex h-10 items-center gap-2 border border-border-strong px-5 text-sm font-bold text-foreground hover:border-primary/50 hover:text-primary transition-colors [clip-path:polygon(10px_0,100%_0,100%_calc(100%-10px),calc(100%-10px)_100%,0_100%,0_10px)]">
                      Ver um exemplo
                    </Link>
                  </div>
                </div>
              </div>
            ) : (
              <ul className="space-y-2">
                {recentGames.map((ug) => {
                  const st = ug.status ? GAME_STATUS[ug.status as GameStatus] : null;
                  return (
                    <li key={ug.id}>
                      <Link href={`/jogos/${ug.game?.id}`} className="group flex items-center gap-4 p-3 border border-transparent hover:border-border hover:bg-[#15171b] transition-colors">
                        <div className="h-[76px] w-[54px] bg-surface-elevated border border-border overflow-hidden shrink-0">
                          {ug.game?.cover_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={ug.game.cover_url} alt="" className="h-full w-full object-cover" />
                          ) : <div className="h-full w-full flex items-center justify-center text-muted bg-[#14161a]"><Gamepad2 size={18} /></div>}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-sm group-hover:text-primary transition-colors line-clamp-1">{ug.game?.name || "Jogo"}</p>
                          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                            {st && <span className="inline-flex items-center gap-1.5"><span className="h-1.5 w-1.5" style={{ backgroundColor: st.color, boxShadow: `0 0 8px ${st.color}88` }} />{st.label}</span>}
                            {ug.rating != null && <span className="inline-flex items-center gap-1 text-[#ffcc4d]"><Star size={11} className="fill-current" /> {Number(ug.rating).toFixed(1)}</span>}
                          </div>
                        </div>
                        <span className="text-[11px] text-muted-foreground shrink-0 hidden sm:block">{formatRelative(ug.updated_at as string)}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>

        {/* COMMUNITY */}
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-border bg-[#141519]">
            <div>
              <p className="text-[10px] font-bold tracking-[0.2em] uppercase text-primary mb-1">Feed</p>
              <h2 className="font-bold display-title text-xl tracking-tight">Comunidade</h2>
            </div>
            <Link href="/comunidade" className="text-sm text-primary hover:text-primary-hover inline-flex items-center gap-1 font-semibold">Ver feed <ArrowRight size={14} /></Link>
          </div>
          <div className="p-4 sm:p-5">
            {feed.length === 0 ? (
              <div className="py-10 px-4 text-center">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center border border-border bg-surface-elevated text-muted">
                  <Gamepad2 size={24} />
                </div>
                <p className="font-semibold text-foreground">O feed ainda está quieto</p>
                <p className="mt-2 text-sm text-muted">Quando você e outros jogadores publicarem, as atividades aparecem aqui.</p>
              </div>
            ) : (
              <ul className="space-y-4">
                {feed.map((p) => (
                  <li key={p.id} className="flex gap-3">
                    <div className="h-9 w-9 bg-[#1a1d14] border border-primary/20 flex items-center justify-center text-[11px] font-bold text-primary shrink-0 [clip-path:polygon(22%_0,100%_0,100%_78%,78%_100%,0_100%,0_22%)]">
                      {(p.profile?.display_name || p.profile?.username || "?").slice(0,1).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm leading-relaxed">
                        <span className="font-semibold text-foreground">{p.profile?.display_name || p.profile?.username || "Alguém"}</span>
                        <span className="text-muted"> {p.type === "review" ? "avaliou" : "publicou"} </span>
                        {p.game?.name && <span className="text-foreground">{p.game.name}</span>}
                      </p>
                      {p.content && <p className="text-xs text-muted mt-1 line-clamp-2">{p.content}</p>}
                      <p className="text-[11px] text-muted-foreground mt-1.5 flex items-center gap-1"><Clock size={10} /> {formatRelative(p.created_at)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      {/* TRENDING */}
      <section>
        <div className="flex items-end justify-between gap-4 mb-4">
          <div>
            <p className="text-[10px] font-bold tracking-[0.22em] uppercase text-primary mb-1">Explorar</p>
            <h2 className="text-2xl font-bold display-title tracking-tight">Jogos em alta</h2>
            <p className="text-sm text-muted mt-1">Capas e dados via IGDB. Clique para ver detalhes e adicionar à sua biblioteca.</p>
          </div>
          <Link href="/explorar" className="text-sm text-primary hover:text-primary-hover inline-flex items-center gap-1 font-semibold shrink-0">
            Explorar tudo <ArrowRight size={14} />
          </Link>
        </div>

{!setup.igdb && trending.length === 0 ? (
          <div className="border border-[#ffcc4d]/30 bg-[#ffcc4d]/5 p-8">
            <p className="text-[10px] font-bold tracking-[0.22em] uppercase text-[#ffcc4d] mb-2">IGDB não configurada</p>
            <h3 className="text-2xl font-bold display-title">CAPAS REAIS DESATIVADAS</h3>
            <p className="mt-2 text-sm text-muted max-w-2xl">Para mostrar capas e dados reais aqui (e na busca), adicione <code className="text-primary/90">IGDB_CLIENT_ID</code> e <code className="text-primary/90">IGDB_CLIENT_SECRET</code> no <code className="text-primary/90">.env.local</code> e reinicie o servidor.</p>
            <div className="mt-5 flex gap-3">
              <Link href="/explorar" className="inline-flex h-10 items-center gap-2 bg-primary px-5 text-sm font-bold text-[#111] hover:bg-primary-hover [clip-path:polygon(10px_0,100%_0,100%_calc(100%-10px),calc(100%-10px)_100%,0_100%,0_10px)]">Ir para explorar</Link>
            </div>
          </div>
        ) : trending.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {trending.slice(0, 6).map((game, index) => (
              <Link key={game.id} href={`/jogos/${game.id}`} className="group block">
                <div className="relative aspect-[3/4] overflow-hidden border border-border bg-[#181a1f] group-hover:border-primary/60 transition-all duration-200 group-hover:-translate-y-1 group-hover:shadow-[0_0_0_1px_rgba(180,255,57,0.2),0_20px_40px_rgba(0,0,0,0.45)]">
                  {game.cover_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={game.cover_url} alt={game.name} className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]" loading="lazy" />
                  ) : (
                    <div className="h-full w-full flex items-center justify-center text-muted"><Gamepad2 size={28} /></div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/10 to-transparent opacity-90" />
                  <div className="absolute top-0 left-0 right-0 h-[2px] bg-primary scale-x-0 group-hover:scale-x-100 transition-transform origin-left" />
                  <div className="absolute top-2 left-2">
                    <span className="inline-flex items-center justify-center h-6 min-w-6 px-1.5 bg-black/70 border border-white/10 text-[10px] font-bold text-white">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  </div>
                  {game.rating != null && (
                    <div className="absolute top-2 right-2">
                      <span className="inline-flex items-center gap-1 bg-black/70 border border-white/10 px-1.5 py-0.5 text-[10px] font-bold text-[#ffcc4d]">
                        <Star size={9} className="fill-current" /> {Number(game.rating).toFixed(1)}
                      </span>
                    </div>
                  )}
                  <div className="absolute bottom-0 left-0 right-0 p-3">
                    <p className="text-[10px] font-bold tracking-[0.14em] uppercase text-primary/80 mb-1">Jogo</p>
                    <p className="text-sm font-semibold text-white leading-snug line-clamp-2">{game.name}</p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="card p-8">
            <p className="text-[10px] font-bold tracking-[0.22em] uppercase text-primary mb-2">IGDB</p>
            <h3 className="text-xl font-bold display-title">Não foi possível carregar os jogos agora</h3>
            <p className="mt-2 text-sm text-muted max-w-2xl">{igdbError || "Verifique suas credenciais da IGDB no .env.local e a conexão com a internet, depois reinicie o servidor."}</p>
            <div className="mt-5">
              <Link href="/explorar" className="inline-flex h-10 items-center gap-2 bg-primary px-5 text-sm font-bold text-[#111] hover:bg-primary-hover [clip-path:polygon(10px_0,100%_0,100%_calc(100%-10px),calc(100%-10px)_100%,0_100%,0_10px)]">Ir para explorar</Link>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
