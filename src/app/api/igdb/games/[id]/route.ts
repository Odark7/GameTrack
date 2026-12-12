import { NextResponse } from "next/server";
import { getGameById, mapIgdbToGame, upsertGameCache } from "@/lib/igdb";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const gameId = Number(id);
  if (!Number.isFinite(gameId)) {
    return NextResponse.json({ error: "ID inválido" }, { status: 400 });
  }
  try {
    // Tenta cachear no Supabase (se configurado/autenticado) e retorna o jogo
    const cached = await upsertGameCache(gameId).catch(() => null);
    if (cached) return NextResponse.json({ game: cached, error: null });

    const g = await getGameById(gameId);
    if (!g) return NextResponse.json({ error: "Jogo não encontrado" }, { status: 404 });
    return NextResponse.json({ game: mapIgdbToGame(g), error: null });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "Erro ao buscar jogo.";
    const status = message.includes("não configurado") ? 503 : 500;
    return NextResponse.json({ game: null, error: message }, { status });
  }
}
