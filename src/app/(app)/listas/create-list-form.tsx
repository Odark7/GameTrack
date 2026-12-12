"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export function CreateListForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [isPublic, setIsPublic] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const t = title.trim();
    if (!t) return;
    setLoading(true); setError(null);
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Não autenticado.");
      const { error } = await supabase.from("custom_lists").insert({ user_id: user.id, title: t, description: description.trim() || null, is_public: isPublic });
      if (error) throw error;
      setTitle(""); setDescription(""); setIsPublic(true);
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Erro ao criar lista.");
    } finally { setLoading(false); }
  }

  return (
    <form onSubmit={onSubmit} className="card p-5 space-y-4 max-w-2xl">
      <h2 className="font-bold display-title text-lg">Nova lista</h2>
      <Input label="Título" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex: Meus RPGs favoritos" maxLength={80} required />
      <Textarea label="Descrição (opcional)" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={280} />
      <label className="flex items-center gap-3 text-sm text-[#d7dbe0]">
        <input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} className="accent-[#b4ff39]" />
        Lista pública
      </label>
      {error && <p className="text-sm text-[#ff8a93]">{error}</p>}
      <Button type="submit" loading={loading} disabled={!title.trim()}>Criar lista</Button>
    </form>
  );
}
