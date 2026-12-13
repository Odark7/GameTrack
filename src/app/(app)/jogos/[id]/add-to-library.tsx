"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { GAME_STATUS, type GameStatus } from "@/lib/constants";
import { Plus, Check, Trash2, ChevronDown } from "lucide-react";

type UserGameRow = {
  id: string;
  status: GameStatus;
  rating: number | null;
  hours_played: number | null;
  platform: string | null;
  is_favorite: boolean;
  review: string | null;
  started_at: string | null;
  finished_at: string | null;
};

const statuses: { value: GameStatus; label: string }[] = [
  { value: "playing", label: "Jogando" },
  { value: "completed", label: "Zerado" },
  { value: "want_to_play", label: "Quero jogar" },
  { value: "dropped", label: "Dropado" },
];

type GamePayload = {
  id: number; slug?: string | null; name: string; summary?: string | null; cover_url?: string | null;
  cover_thumb_url?: string | null; first_release_date?: string | null; genres?: string[] | null;
  platforms?: string[] | null; developer?: string | null; publisher?: string | null; rating?: number | null;
  rating_count?: number | null; igdb_url?: string | null; website_url?: string | null;
};

export function AddToLibrary({ game, initial }: { game: GamePayload; initial: UserGameRow | null }) {
  const gameId = game.id;
  const router = useRouter();
  const [row, setRow] = useState<UserGameRow | null>(initial);
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<GameStatus>(initial?.status || "want_to_play");
  const [rating, setRating] = useState<string>(initial?.rating?.toString() ?? "");
  const [hours, setHours] = useState<string>(initial?.hours_played?.toString() ?? "");
  const [platform, setPlatform] = useState(initial?.platform ?? "");
  const [review, setReview] = useState(initial?.review ?? "");
  const [startedAt, setStartedAt] = useState(initial?.started_at ?? "");
  const [finishedAt, setFinishedAt] = useState(initial?.finished_at ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function numOrNull(value: string, max?: number) {
    if (value.trim() === "") return null;
    const n = Number(value);
    if (!Number.isFinite(n)) return null;
    const clamped = max == null ? n : Math.min(max, n);
    return Math.max(0, clamped);
  }

  async function save(nextStatus: GameStatus = status) {
    setError(null);
    setSaving(true);
    try {
      const finalFinishedAt =
        finishedAt || (nextStatus === "completed" && !row?.finished_at ? new Date().toISOString().slice(0, 10) : null);
      const payload = {
        game: {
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
        },
        entry: {
          status: nextStatus,
          rating: numOrNull(rating, 10),
          hours_played: numOrNull(hours),
          platform: platform || null,
          review: review.trim() || null,
          started_at: startedAt || null,
          finished_at: nextStatus === "completed" ? (finishedAt || finalFinishedAt) : (finishedAt || null),
        },
      };
      const res = await fetch("/api/library/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.status === 401) {
        setError("Sua sessão expirou. Redirecionando para o login...");
        window.location.assign(`/login?next=${encodeURIComponent(window.location.pathname)}`);
        return;
      }
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(typeof json.error === "string" ? json.error : "Erro ao salvar.");
      setRow(json.data as UserGameRow);
      setStatus(nextStatus);
      if (json.data?.finished_at) setFinishedAt(json.data.finished_at);
      setOpen(false);
      router.refresh();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erro ao salvar.");
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!row || saving) return;
    if (!confirm("Remover este jogo da sua biblioteca?")) return;
    setError(null);
    setSaving(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.from("user_games").delete().eq("id", row.id);
      if (error) throw error;
      setRow(null);
      setOpen(false);
      router.refresh();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erro ao remover.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="w-full max-w-md">
      <div className="flex items-center gap-2">
        <Button type="button" onClick={() => setOpen((v) => !v)} variant={row ? "secondary" : "primary"}>
          {row ? <Check size={16} /> : <Plus size={16} />}
          {row ? GAME_STATUS[row.status].label : "Adicionar à biblioteca"}
          <ChevronDown size={14} className="opacity-70" />
        </Button>
        {row && (
          <button type="button" onClick={remove} disabled={saving} className="h-10 w-10 inline-flex items-center justify-center rounded-lg border border-border text-muted hover:text-[#ff8a93] hover:border-danger/40 hover:bg-danger/10 transition-colors" aria-label="Remover da biblioteca">
            <Trash2 size={16} />
          </button>
        )}
      </div>
      {error && !open && <p className="mt-2 text-sm text-[#ff8a93]">{error}</p>}

      {open && (
        <div className="relative z-20 mt-3 w-full rounded-xl border border-border bg-[#14181e] p-4 shadow-2xl">
          <h3 className="font-semibold mb-3">{row ? "Editar na biblioteca" : "Adicionar à biblioteca"}</h3>
          <div className="space-y-3">
            <label className="block space-y-1.5">
              <span className="text-sm text-[#d7dbe0]">Status</span>
              <select value={status} onChange={(e) => setStatus(e.target.value as GameStatus)} className="h-10 w-full rounded-lg border border-border bg-[#0f1217] px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40">
                {statuses.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1.5">
                <span className="text-sm text-[#d7dbe0]">Nota (0-10)</span>
                <input type="number" min={0} max={10} step={0.5} value={rating} onChange={(e) => setRating(e.target.value)} className="h-10 w-full rounded-lg border border-border bg-[#0f1217] px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40" placeholder="Ex: 8.5" />
              </label>
              <label className="block space-y-1.5">
                <span className="text-sm text-[#d7dbe0]">Horas jogadas</span>
                <input type="number" min={0} step={0.5} value={hours} onChange={(e) => setHours(e.target.value)} className="h-10 w-full rounded-lg border border-border bg-[#0f1217] px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40" placeholder="Ex: 40" />
              </label>
            </div>
            <label className="block space-y-1.5">
              <span className="text-sm text-[#d7dbe0]">Plataforma</span>
              <input value={platform} onChange={(e) => setPlatform(e.target.value)} className="h-10 w-full rounded-lg border border-border bg-[#0f1217] px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40" placeholder="Ex: PC, PS5..." />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1.5">
                <span className="text-sm text-[#d7dbe0]">Início</span>
                <input type="date" value={startedAt} onChange={(e) => setStartedAt(e.target.value)} className="h-10 w-full rounded-lg border border-border bg-[#0f1217] px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40" />
              </label>
              <label className="block space-y-1.5">
                <span className="text-sm text-[#d7dbe0]">Conclusão</span>
                <input type="date" value={finishedAt} onChange={(e) => setFinishedAt(e.target.value)} className="h-10 w-full rounded-lg border border-border bg-[#0f1217] px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40" />
              </label>
            </div>
            {status === "completed" && !finishedAt && (
              <p className="text-[11px] text-muted-foreground">Se você salvar como zerado sem data, vamos registrar a data de hoje automaticamente.</p>
            )}
            <label className="block space-y-1.5">
              <span className="text-sm text-[#d7dbe0]">Review / comentário</span>
              <textarea value={review} onChange={(e) => setReview(e.target.value)} rows={3} className="w-full rounded-lg border border-border bg-[#0f1217] px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40" placeholder="O que você achou do jogo?" />
            </label>
            {error && <p className="text-sm text-[#ff8a93]">{error}</p>}
            <div className="flex items-center gap-2 pt-1">
              <Button type="button" onClick={() => save()} loading={saving} className="flex-1">Salvar</Button>
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
