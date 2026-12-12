"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export function DiaryForm({ games }: { games: { id: number; name: string }[] }) {
  const router = useRouter();
  const [gameId, setGameId] = useState(games[0]?.id ? String(games[0].id) : "");
  const [playedAt, setPlayedAt] = useState(() => new Date().toISOString().slice(0, 10));
  const [hours, setHours] = useState("");
  const [minutes, setMinutes] = useState("");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!gameId) { setError("Selecione um jogo da sua biblioteca."); return; }
    setLoading(true); setError(null); setOk(false);
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Não autenticado.");
      const { error } = await supabase.from("gameplay_logs").insert({
        user_id: user.id,
        game_id: Number(gameId),
        played_at: playedAt,
        hours: hours ? Number(hours) : null,
        minutes: minutes ? Number(minutes) : null,
        note: note.trim() || null,
      });
      if (error) throw error;
      setNote(""); setHours(""); setMinutes(""); setOk(true);
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Erro ao salvar sessão.");
    } finally { setLoading(false); }
  }

  return (
    <form onSubmit={onSubmit} className="card p-5 space-y-4">
      <h2 className="font-bold display-title text-lg">Registrar sessão</h2>
      {games.length === 0 ? (
        <p className="text-sm text-muted">Adicione jogos à sua biblioteca primeiro para registrar sessões no diário.</p>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="block space-y-1.5 sm:col-span-2">
              <span className="block text-sm font-medium text-[#d7dbe0]">Jogo</span>
              <select value={gameId} onChange={(e) => setGameId(e.target.value)} className="h-11 w-full border border-border bg-[#121318] px-3 text-sm text-foreground [clip-path:polygon(10px_0,100%_0,100%_calc(100%-10px),calc(100%-10px)_100%,0_100%,0_10px)]">
                {games.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
              </select>
            </label>
            <Input label="Data" type="date" value={playedAt} onChange={(e) => setPlayedAt(e.target.value)} />
            <div className="grid grid-cols-2 gap-3">
              <Input label="Horas" type="number" min={0} value={hours} onChange={(e) => setHours(e.target.value)} />
              <Input label="Min" type="number" min={0} max={59} value={minutes} onChange={(e) => setMinutes(e.target.value)} />
            </div>
          </div>
          <Textarea label="Nota (opcional)" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} placeholder="Como foi a sessão?" />
          {error && <p className="text-sm text-[#ff8a93]">{error}</p>}
          {ok && <p className="text-sm text-primary">Sessão registrada.</p>}
          <Button type="submit" loading={loading}>Salvar sessão</Button>
        </>
      )}
    </form>
  );
}
