import { NextResponse } from "next/server";
import { searchGames, mapIgdbToGame } from "@/lib/igdb";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") || "").trim();
  const limit = Math.min(Number(searchParams.get("limit") || 20), 40);
  const offset = Math.max(Number(searchParams.get("offset") || 0), 0);

  if (!q) return NextResponse.json({ results: [], error: null });

  try {
    const results = await searchGames(q, limit, offset);
    return NextResponse.json({ results: results.map(mapIgdbToGame), error: null });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "Erro ao buscar jogos.";
    const status = message.includes("não configurado") ? 503 : 500;
    return NextResponse.json({ results: [], error: message }, { status });
  }
}
