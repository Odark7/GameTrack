import type { Metadata } from "next";
import { ExploreClient } from "./explore-client";

export const metadata: Metadata = { title: "Explorar jogos" };

export default async function ExplorarPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const sp = await searchParams;
  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden border border-primary/20 bg-[#101114] p-6 sm:p-8">
        <div className="absolute inset-0 bg-grid opacity-40 pointer-events-none" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_50%_80%_at_80%_20%,rgba(180,255,57,0.12),transparent_60%)] pointer-events-none" />
        <div className="absolute left-0 top-0 bottom-0 w-[3px] bg-primary shadow-[0_0_16px_rgba(180,255,57,0.5)]" />
        <div className="relative">
          <p className="text-[11px] font-bold tracking-[0.22em] uppercase text-primary mb-2">Catálogo IGDB</p>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight display-title leading-[0.95]">EXPLORAR <span className="text-primary">JOGOS</span></h1>
          <p className="mt-3 text-muted max-w-2xl">Pesquise qualquer jogo, veja capas e detalhes, e adicione direto na sua biblioteca.</p>
        </div>
      </div>
      <ExploreClient initialQuery={sp.q || ""} />
    </div>
  );
}
