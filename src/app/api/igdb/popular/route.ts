import { NextResponse } from "next/server";
import { popularGames, mapIgdbToGame } from "@/lib/igdb";

export async function GET() {
  try {
    const results = await popularGames(24);
    return NextResponse.json({ results: results.map(mapIgdbToGame), error: null });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "Erro ao buscar jogos.";
    const status = message.includes("não configurado") ? 503 : 500;
    return NextResponse.json({ results: [], error: message }, { status });
  }
}
