import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { GAME_STATUS, type GameStatus } from "@/lib/constants";
import { formatDate } from "@/lib/utils";
import { Calendar, Gamepad2, Star, Trophy, Shield, CalendarDays } from "lucide-react";
import { YearSelect } from "./year-select";

type Props = { params: Promise<{ username: string }>; searchParams: Promise<{ tab?: string; year?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username } = await params;
  return { title: `@${username}` };
}

export default async function ProfilePage({ params, searchParams }: Props) {
  const { username } = await params;
  const sp = await searchParams;
  const tab = sp.tab === "ano" ? "ano" : "geral";
  const currentYear = new Date().getFullYear();
  const selectedYear = Number(sp.year) || currentYear;

  if (!isSupabaseConfigured()) {
    return <div className="card p-8 text-center text-muted">Configure o Supabase para ver perfis.</div>;
  }

  const supabase = await createClient();
  const me = await getCurrentProfile();

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .ilike("username", username)
    .maybeSingle();

  if (!profile) notFound();

  const isOwner = me?.id === profile.id;
  const canSeeLibrary = profile.library_public || isOwner;

  const [{ data: userGames }, { data: yearGames }, { data: allCompletedYears }] = await Promise.all([
    canSeeLibrary
      ? supabase
          .from("user_games")
          .select("id,status,rating,hours_played,finished_at,updated_at,game:games(id,name,cover_url,genres)")
          .eq("user_id", profile.id)
          .order("updated_at", { ascending: false })
      : Promise.resolve({ data: [] }),
    canSeeLibrary
      ? supabase
          .from("user_games")
          .select("id,status,rating,hours_played,finished_at,platform,game:games(id,name,cover_url,genres,first_release_date)")
          .eq("user_id", profile.id)
          .eq("status", "completed")
          .gte("finished_at", `${selectedYear}-01-01`)
          .lte("finished_at", `${selectedYear}-12-31`)
          .order("finished_at", { ascending: false })
      : Promise.resolve({ data: [] }),
    canSeeLibrary
      ? supabase
          .from("user_games")
          .select("finished_at")
          .eq("user_id", profile.id)
          .eq("status", "completed")
          .not("finished_at", "is", null)
      : Promise.resolve({ data: [] }),
  ]);

  const games = (userGames || []) as any[];
  const stats = { playing: 0, completed: 0, dropped: 0, want_to_play: 0, totalHours: 0, rated: 0, ratingSum: 0 };
  for (const g of games) {
    if (g.status in stats) (stats as any)[g.status]++;
    if (g.hours_played) stats.totalHours += Number(g.hours_played);
    if (g.rating != null) { stats.rated++; stats.ratingSum += Number(g.rating); }
  }
  const avg = stats.rated ? (stats.ratingSum / stats.rated).toFixed(1) : "—";

  const yearSet = new Set<number>();
  for (const r of (allCompletedYears || []) as any[]) {
    if (r.finished_at) yearSet.add(new Date(r.finished_at).getFullYear());
  }
  yearSet.add(currentYear);
  const availableYears = Array.from(yearSet).sort((a, b) => b - a);
  const completedThisYear = (yearGames || []) as any[];

  const recent = games.slice(0, 6);
  const favorites = games.filter((g: any) => g.rating != null).sort((a: any,b: any) => Number(b.rating)-Number(a.rating)).slice(0, 6);

  return (
    <div className="space-y-6">
      <section className="card overflow-hidden">
        <div className="h-36 sm:h-52 bg-gradient-to-r from-[#14180f] via-[#15171b] to-[#0f1114] relative">
          {profile.banner_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={profile.banner_url} alt="" className="absolute inset-0 h-full w-full object-cover opacity-70" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#111216] via-[#111216]/20 to-transparent" />
        </div>
        <div className="px-5 sm:px-6 pb-5">
          <div className="-mt-10 sm:-mt-12 flex flex-col sm:flex-row sm:items-end gap-4">
            <div className="ring-4 ring-[#111216] w-fit [clip-path:polygon(22%_0,100%_0,100%_78%,78%_100%,0_100%,0_22%)]">
              <Avatar src={profile.avatar_url} name={profile.display_name || profile.username} size={88} />
            </div>
            <div className="flex-1 min-w-0 pb-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight truncate">{profile.display_name || profile.username}</h1>
                {!profile.is_public && <Badge className="bg-[#1a1f28] text-muted border-border"><Shield size={11} className="mr-1" />Privado</Badge>}
              </div>
              <p className="text-sm text-muted">@{profile.username}</p>
            </div>
            {isOwner && (
              <Link href="/configuracoes" className="inline-flex h-10 items-center border border-border-strong px-4 text-sm font-bold tracking-wide text-foreground hover:border-primary/50 hover:text-primary transition-colors w-fit [clip-path:polygon(10px_0,100%_0,100%_calc(100%-10px),calc(100%-10px)_100%,0_100%,0_10px)]">
                Editar perfil
              </Link>
            )}
          </div>
          {profile.bio && <p className="mt-4 text-sm text-[#c9ced6] max-w-3xl leading-relaxed">{profile.bio}</p>}
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted">
            <span className="inline-flex items-center gap-1.5"><Calendar size={14} /> Entrou em {formatDate(profile.created_at)}</span>
            {profile.favorite_platforms?.length > 0 && <span className="inline-flex items-center gap-1.5"><Gamepad2 size={14} /> {profile.favorite_platforms.slice(0,4).join(", ")}</span>}
          </div>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card p-4"><p className="text-[11px] font-semibold tracking-[0.16em] uppercase text-muted">Zerados</p><p className="mt-2 text-3xl font-bold display-title text-primary">{stats.completed}</p></div>
        <div className="card p-4"><p className="text-[11px] font-semibold tracking-[0.16em] uppercase text-muted">Jogando</p><p className="mt-2 text-3xl font-bold display-title text-[#8ad7ff]">{stats.playing}</p></div>
        <div className="card p-4"><p className="text-[11px] font-semibold tracking-[0.16em] uppercase text-muted">Horas registradas</p><p className="mt-2 text-3xl font-bold display-title">{stats.totalHours.toFixed(0)}h</p></div>
        <div className="card p-4"><p className="text-[11px] font-semibold tracking-[0.16em] uppercase text-muted">Média das notas</p><p className="mt-2 text-3xl font-bold display-title text-[#ffcc4d]">{avg}</p></div>
      </div>

      <div className="flex gap-2 border-b border-border">
        <Link href={`/perfil/${profile.username}?tab=geral`} className={`px-3 py-3 text-sm font-bold tracking-wide uppercase border-b-2 -mb-px transition-colors ${tab === "geral" ? "border-primary text-primary" : "border-transparent text-muted hover:text-foreground"}`}>
          Visão geral
        </Link>
        <Link href={`/perfil/${profile.username}?tab=ano&year=${currentYear}`} className={`px-3 py-3 text-sm font-bold tracking-wide uppercase border-b-2 -mb-px transition-colors ${tab === "ano" ? "border-primary text-primary" : "border-transparent text-muted hover:text-foreground"}`}>
          Zerados no ano
        </Link>
      </div>

      {tab === "ano" ? (
        <section className="space-y-5">
          <div className="rounded-xl border border-primary/20 bg-[linear-gradient(135deg,rgba(180,255,57,0.08),rgba(17,18,22,0.96)_45%,rgba(14,15,18,1))] p-5 sm:p-6 relative overflow-hidden">
            <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-primary/10 blur-2xl pointer-events-none" />
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
              <div>
                <p className="text-[11px] text-primary font-bold tracking-[0.22em] uppercase inline-flex items-center gap-2"><CalendarDays size={14} /> Moldura do ano</p>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mt-2 display-title">Jogos zerados em <span className="text-primary">{selectedYear}</span></h2>
                <p className="text-sm text-muted mt-1 max-w-2xl">
                  {selectedYear === currentYear
                    ? "Sua moldura do ano atual. Ela mostra só os jogos marcados como zerados com data de conclusão neste ano. Em 1º de janeiro o ano vira um registro guardado e uma nova moldura começa."
                    : `Registro guardado de ${selectedYear}. Essa moldura fica salva no seu perfil para você revisitar quando quiser.`}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted">Ano:</span>
                  <YearSelect username={profile.username} selectedYear={selectedYear} years={availableYears} />
                </div>
                {isOwner && selectedYear === currentYear && (
                  <Link href="/explorar" className="inline-flex h-10 items-center bg-primary px-5 text-sm font-bold text-[#111] hover:bg-primary-hover transition-colors whitespace-nowrap [clip-path:polygon(10px_0,100%_0,100%_calc(100%-10px),calc(100%-10px)_100%,0_100%,0_10px)]">
                    + Adicionar jogo
                  </Link>
                )}
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="card p-5">
              <p className="text-[11px] font-semibold tracking-[0.16em] uppercase text-muted">Zerados em {selectedYear}</p>
              <p className="mt-2 text-4xl font-bold display-title text-primary">{completedThisYear.length}</p>
            </div>
            <div className="card p-5">
              <p className="text-[11px] font-semibold tracking-[0.16em] uppercase text-muted">Nota média (ano)</p>
              <p className="mt-2 text-4xl font-bold display-title text-[#ffcc4d]">
                {(() => { const rated = completedThisYear.filter((g: any) => g.rating != null); return rated.length ? (rated.reduce((a: number,g: any)=>a+Number(g.rating),0)/rated.length).toFixed(1) : "—"; })()}
              </p>
            </div>
            <div className="card p-5">
              <p className="text-[11px] font-semibold tracking-[0.16em] uppercase text-muted">Horas (ano)</p>
              <p className="mt-2 text-4xl font-bold display-title">
                {completedThisYear.reduce((a: number, g: any) => a + Number(g.hours_played || 0), 0).toFixed(0)}h
              </p>
            </div>
          </div>

          {!canSeeLibrary ? (
            <div className="card p-8 text-center text-muted">A biblioteca deste perfil é privada.</div>
          ) : completedThisYear.length === 0 ? (
            <div className="card p-10 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-surface-elevated text-muted"><Trophy size={22} /></div>
              <p className="font-medium">Nenhum jogo zerado em {selectedYear}</p>
              <p className="mt-1 text-sm text-muted max-w-md mx-auto">
                {isOwner
                  ? "Quando você marcar um jogo como Zerado e informar a data de conclusão, ele aparece aqui nessa moldura do ano."
                  : "Este usuário ainda não registrou jogos zerados neste ano."}
              </p>
              {isOwner && <Link href="/explorar" className="inline-flex mt-4 h-9 items-center rounded-lg bg-primary px-4 text-sm font-medium text-white hover:bg-primary-hover">Adicionar jogo</Link>}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-x-4 gap-y-7">
              {completedThisYear.map((item: any) => {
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
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold tracking-wide uppercase border backdrop-blur-sm" style={{ backgroundColor: "rgba(10,12,15,0.78)", borderColor: "rgba(180,255,57,0.35)", color: "#d7ff8a" }}>
                          <span className="h-1.5 w-1.5" style={{ backgroundColor: "#b4ff39", boxShadow: "0 0 8px rgba(180,255,57,0.6)" }} />
                          Zerado
                        </span>
                      </div>
                    </div>
                    <div className="mt-2.5 px-0.5">
                      <h3 className="text-sm font-medium text-foreground leading-snug line-clamp-2 group-hover:text-[#d7cffd] transition-colors">{game?.name || "Jogo"}</h3>
                      <div className="mt-1 flex items-center gap-2 text-[11px] text-muted">
                        {item.finished_at && <span>{formatDate(item.finished_at)}</span>}
                        {item.rating != null && <span className="inline-flex items-center gap-1 text-[#ffcc4d]"><Star size={10} className="fill-current" /> {Number(item.rating).toFixed(1)}</span>}
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <section className="card">
            <div className="px-5 py-4 border-b border-border flex items-center justify-between">
              <div>
                <h2 className="font-semibold">Atividade recente</h2>
                <p className="text-xs text-muted mt-0.5">Últimos jogos atualizados</p>
              </div>
            </div>
            <div className="p-4">
              {!canSeeLibrary ? (
                <p className="text-sm text-muted py-8 text-center">Biblioteca privada.</p>
              ) : recent.length === 0 ? (
                <p className="text-sm text-muted py-8 text-center">Nenhum jogo na biblioteca ainda.</p>
              ) : (
                <ul className="divide-y divide-border">
                  {recent.map((ug: any) => {
                    const st = GAME_STATUS[ug.status as GameStatus];
                    return (
                      <li key={ug.id} className="flex items-center gap-4 py-3">
                        <div className="h-14 w-10 rounded-md bg-surface-elevated border border-border overflow-hidden shrink-0">
                          {ug.game?.cover_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={ug.game.cover_url} alt="" className="h-full w-full object-cover" />
                          ) : <div className="h-full w-full flex items-center justify-center text-muted"><Gamepad2 size={16} /></div>}
                        </div>
                        <div className="min-w-0 flex-1">
                          <Link href={`/jogos/${ug.game?.id}`} className="font-medium text-sm hover:text-primary truncate block">{ug.game?.name || "Jogo"}</Link>
                          <div className="mt-1 flex items-center gap-2 text-xs text-muted">
                            <span className="inline-flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: st?.color }} />{st?.label}</span>
                            {ug.rating != null && <span className="inline-flex items-center gap-1 text-[#ffcc4d]"><Star size={11} className="fill-current" /> {Number(ug.rating).toFixed(1)}</span>}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </section>

          <section className="card">
            <div className="px-5 py-4 border-b border-border">
              <h2 className="font-semibold">Melhores notas</h2>
              <p className="text-xs text-muted mt-0.5">Jogos mais bem avaliados por este perfil</p>
            </div>
            <div className="p-4">
              {!canSeeLibrary ? (
                <p className="text-sm text-muted py-8 text-center">Biblioteca privada.</p>
              ) : favorites.length === 0 ? (
                <p className="text-sm text-muted py-8 text-center">Ainda sem avaliações.</p>
              ) : (
                <ul className="space-y-3">
                  {favorites.map((ug: any) => (
                    <li key={ug.id} className="flex items-center gap-3">
                      <div className="h-10 w-8 rounded bg-surface-elevated border border-border overflow-hidden shrink-0">
                        {ug.game?.cover_url ? <img src={ug.game.cover_url} alt="" className="h-full w-full object-cover" /> : null}
                      </div>
                      <div className="min-w-0 flex-1">
                        <Link href={`/jogos/${ug.game?.id}`} className="text-sm font-medium hover:text-primary truncate block">{ug.game?.name}</Link>
                      </div>
                      <span className="text-sm font-bold text-[#ffcc4d] inline-flex items-center gap-1"><Star size={12} className="fill-current" />{Number(ug.rating).toFixed(1)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
