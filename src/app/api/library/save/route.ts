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
    if (!game?.id || !game?.name) return NextResponse.json({ error: "Jogo inválido." }, { status: 400 });

    // upsert game cache
    const { error: gameErr } = await supabase.from("games").upsert({
      id: game.id,
      slug: game.slug ?? null,
      name: game.name,
      summary: game.summary ?? null,
      cover_url: game.cover_url ?? null,
      cover_thumb_url: game.cover_thumb_url ?? null,
      first_release_date: game.first_release_date ?? null,
      genres: game.genres ?? [],
      platforms: game.platforms ?? [],
      developer: game.developer ?? null,
      publisher: game.publisher ?? null,
      rating: game.rating ?? null,
      rating_count: game.rating_count ?? null,
      igdb_url: game.igdb_url ?? null,
      website_url: game.website_url ?? null,
      updated_at: new Date().toISOString(),
    }, { onConflict: "id" });
    if (gameErr) return NextResponse.json({ error: gameErr.message }, { status: 400 });

    const cleanDate = (v: unknown) => (typeof v === "string" && v.trim() ? v : null);
    const payload = {
      user_id: user.id,
      game_id: game.id,
      status: entry?.status || "want_to_play",
      rating: entry?.rating ?? null,
      hours_played: entry?.hours_played ?? null,
      platform: entry?.platform || null,
      review: entry?.review || null,
      started_at: cleanDate(entry?.started_at),
      finished_at: cleanDate(entry?.finished_at),
      is_favorite: entry?.is_favorite ?? false,
    };

    const { data, error } = await supabase
      .from("user_games")
      .upsert(payload, { onConflict: "user_id,game_id" })
      .select("id,status,rating,hours_played,platform,is_favorite,review,started_at,finished_at,game_id")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });

    return NextResponse.json({ data });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "Erro ao salvar.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
