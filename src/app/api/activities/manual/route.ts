import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getPlatform } from "@/lib/platforms";
import {
  isMissingTableError,
  slugifyGameName,
  statusFromLastPlayed,
} from "@/lib/activities";

/**
 * Registro manual de sessão — alternativa honesta para plataformas sem API
 * pública de histórico. Os dados são marcados como source="manual".
 */
export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });

    const body = (await request.json().catch(() => ({}))) as {
      platform?: string;
      gameName?: string;
      minutes?: number | string;
      playedAt?: string;
      coverUrl?: string;
      playingNow?: boolean;
    };

    const platform = getPlatform(body.platform);
    if (!platform) return NextResponse.json({ error: "Escolha uma plataforma válida." }, { status: 400 });

    const gameName = String(body.gameName ?? "").trim();
    if (gameName.length < 2 || gameName.length > 140) {
      return NextResponse.json({ error: "Informe o nome do jogo (2 a 140 caracteres)." }, { status: 400 });
    }

    const minutes = Math.round(Number(body.minutes));
    if (!Number.isFinite(minutes) || minutes < 1 || minutes > 2880) {
      return NextResponse.json({ error: "Informe uma duração entre 1 e 2880 minutos." }, { status: 400 });
    }

    const now = new Date();
    let playedAt = body.playedAt ? new Date(body.playedAt) : now;
    if (!Number.isFinite(playedAt.getTime())) playedAt = now;
    if (playedAt.getTime() > now.getTime()) playedAt = now;

    const playingNow = Boolean(body.playingNow);
    const platformGameId = `manual:${slugifyGameName(gameName) || "jogo"}`;

    const { data: existing, error: existingError } = await supabase
      .from("game_activities")
      .select("id,playtime_minutes")
      .eq("user_id", user.id)
      .eq("platform", platform.id)
      .eq("platform_game_id", platformGameId)
      .maybeSingle();

    if (existingError && isMissingTableError(existingError)) {
      return NextResponse.json(
        {
          error:
            "As tabelas de Atividades ainda não existem no Supabase. Rode supabase/migrations/0003_activities.sql no SQL Editor.",
          code: "migration_required",
        },
        { status: 409 }
      );
    }

    const { data: account } = await supabase
      .from("connected_accounts")
      .select("id")
      .eq("user_id", user.id)
      .eq("platform", platform.id)
      .maybeSingle();

    const totalMinutes = Math.max(0, (existing?.playtime_minutes ?? 0) + minutes);
    const status = playingNow ? "playing" : statusFromLastPlayed(playedAt.toISOString());

    const { data: activity, error } = await supabase
      .from("game_activities")
      .upsert(
        {
          user_id: user.id,
          account_id: account?.id ?? null,
          platform: platform.id,
          platform_game_id: platformGameId,
          game_name: gameName,
          cover_url: body.coverUrl?.trim() || null,
          playtime_minutes: totalMinutes,
          last_played_at: playedAt.toISOString(),
          is_playing_now: playingNow,
          status,
          source: "manual",
          metadata: { manual: true },
        },
        { onConflict: "user_id,platform,platform_game_id" }
      )
      .select("id,game_name,platform,playtime_minutes,last_played_at,status,source")
      .maybeSingle();

    if (error) {
      if (isMissingTableError(error)) {
        return NextResponse.json(
          {
            error:
              "As tabelas de Atividades ainda não existem no Supabase. Rode supabase/migrations/0003_activities.sql no SQL Editor.",
            code: "migration_required",
          },
          { status: 409 }
        );
      }
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    const startedAt = new Date(playedAt.getTime() - minutes * 60_000);
    await supabase.from("activity_sessions").insert({
      user_id: user.id,
      activity_id: activity?.id ?? null,
      platform: platform.id,
      game_name: gameName,
      started_at: startedAt.toISOString(),
      ended_at: playingNow ? null : playedAt.toISOString(),
      duration_minutes: playingNow ? null : minutes,
      source: "manual",
    });

    return NextResponse.json({ ok: true, activity });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erro ao registrar a sessão.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
