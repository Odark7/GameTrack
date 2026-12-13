import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });

    const body = await request.json();
    const game = body.game;
    const entry = body.entry;
    const gameId = Number(game?.id);
    if (!Number.isFinite(gameId) || !game?.name) return NextResponse.json({ error: "Jogo inválido." }, { status: 400 });

    // Garante que o perfil existe (não sobrescreve dados do perfil já configurado)
    const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
    const displayName =
      (typeof meta.display_name === "string" && meta.display_name.trim()) ||
      (user.email ? user.email.split("@")[0] : "Jogador");
    const { error: profileErr } = await supabase.from("profiles").upsert(
      { id: user.id, display_name: displayName },
      { onConflict: "id", ignoreDuplicates: true }
    );
    if (profileErr) {
      // fallback: tenta insert simples (caso ignoreDuplicates não seja aceito por algum motivo)
      const { error: insErr } = await supabase.from("profiles").insert({ id: user.id, display_name: displayName });
      if (insErr && !/duplicate|already exists|23505/i.test(insErr.message)) {
        return NextResponse.json({ error: `Perfil: ${insErr.message}` }, { status: 400 });
      }
    }

    const cleanDate = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}/.test(v.trim()) ? v.trim().slice(0, 10) : null);
    const cleanText = (v: unknown) => (typeof v === "string" ? v.replace(/\u0000/g, "") : null);
    const cleanNumber = (v: unknown, max?: number) => {
      if (v == null || v === "") return null;
      const n = Number(v);
      if (!Number.isFinite(n)) return null;
      const clamped = max == null ? n : Math.min(max, n);
      return Math.max(0, clamped);
    };
    const cleanList = (v: unknown) =>
      Array.isArray(v) ? v.filter((item): item is string => typeof item === "string" && item.length > 0) : [];

    const { error: gameErr } = await supabase.from("games").upsert({
      id: gameId,
      slug: cleanText(game.slug),
      name: cleanText(game.name) || "Jogo",
      summary: cleanText(game.summary),
      cover_url: cleanText(game.cover_url),
      cover_thumb_url: cleanText(game.cover_thumb_url),
      first_release_date: cleanDate(game.first_release_date),
      genres: cleanList(game.genres),
      platforms: cleanList(game.platforms),
      developer: cleanText(game.developer),
      publisher: cleanText(game.publisher),
      rating: cleanNumber(game.rating, 999),
      rating_count: cleanNumber(game.rating_count) == null ? null : Math.round(cleanNumber(game.rating_count)!),
      igdb_url: cleanText(game.igdb_url),
      website_url: cleanText(game.website_url),
      updated_at: new Date().toISOString(),
    }, { onConflict: "id" });
    if (gameErr) return NextResponse.json({ error: `Jogo: ${gameErr.message}` }, { status: 400 });

    const statuses = new Set(["playing", "completed", "dropped", "want_to_play"]);
    const status = statuses.has(entry?.status) ? entry.status : "want_to_play";
    const finalFinishedAt = cleanDate(entry?.finished_at) || (status === "completed" ? new Date().toISOString().slice(0, 10) : null);
    const payload = {
      user_id: user.id,
      game_id: gameId,
      status,
      rating: cleanNumber(entry?.rating, 10),
      hours_played: cleanNumber(entry?.hours_played),
      platform: cleanText(entry?.platform),
      review: cleanText(entry?.review),
      started_at: cleanDate(entry?.started_at),
      finished_at: status === "completed" ? finalFinishedAt : cleanDate(entry?.finished_at),
      is_favorite: Boolean(entry?.is_favorite),
    };

    const columns = "id,status,rating,hours_played,platform,is_favorite,review,started_at,finished_at,game_id";
    let saved = await supabase
      .from("user_games")
      .upsert(payload, { onConflict: "user_id,game_id" })
      .select(columns)
      .maybeSingle();

    if (saved.error && /no unique|on conflict|42P10/i.test(saved.error.message)) {
      const existing = await supabase
        .from("user_games")
        .select("id")
        .eq("user_id", user.id)
        .eq("game_id", gameId)
        .maybeSingle();
      saved = existing.data
        ? await supabase.from("user_games").update(payload).eq("id", existing.data.id).select(columns).maybeSingle()
        : await supabase.from("user_games").insert(payload).select(columns).maybeSingle();
    }
    if (saved.error) return NextResponse.json({ error: saved.error.message }, { status: 400 });
    if (!saved.data) return NextResponse.json({ error: "Não foi possível gravar o jogo na biblioteca." }, { status: 400 });

    return NextResponse.json({ data: saved.data });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "Erro ao salvar.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
