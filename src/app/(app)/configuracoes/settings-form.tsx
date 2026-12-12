"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { Profile } from "@/types/database";

const PLATFORMS = ["PC", "PlayStation 5", "PlayStation 4", "Xbox Series X|S", "Xbox One", "Nintendo Switch", "Mobile"];

export function SettingsForm({ profile }: { profile: Profile }) {
  const router = useRouter();
  const [displayName, setDisplayName] = useState(profile.display_name || "");
  const [bio, setBio] = useState(profile.bio || "");
  const [platforms, setPlatforms] = useState<string[]>(profile.favorite_platforms || []);
  const [avatarUrl, setAvatarUrl] = useState(profile.avatar_url || "");
  const [bannerUrl, setBannerUrl] = useState(profile.banner_url || "");
  const [isPublic, setIsPublic] = useState(profile.is_public);
  const [libraryPublic, setLibraryPublic] = useState(profile.library_public);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function togglePlatform(p: string) {
    setPlatforms((prev) => prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError(null); setMsg(null);
    try {
      const supabase = createClient();
      const { error } = await supabase.from("profiles").update({
        display_name: displayName.trim() || profile.username,
        bio: bio.trim() || null,
        favorite_platforms: platforms,
        avatar_url: avatarUrl.trim() || null,
        banner_url: bannerUrl.trim() || null,
        is_public: isPublic,
        library_public: libraryPublic,
      }).eq("id", profile.id);
      if (error) { setError(error.message); return; }
      setMsg("Perfil salvo.");
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Erro ao salvar.");
    } finally { setLoading(false); }
  }

  return (
    <form onSubmit={onSubmit} className="card p-6 space-y-5 max-w-2xl">
      <Input label="Nome de exibição" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
      <div className="space-y-1.5">
        <span className="block text-sm font-medium text-[#d7dbe0]">Nome de usuário</span>
        <div className="h-11 flex items-center px-3 border border-border bg-[#101114] text-muted">@{profile.username}</div>
        <p className="text-xs text-muted-foreground">O username é definido no onboarding (não editável nesta versão).</p>
      </div>
      <Textarea label="Bio" value={bio} onChange={(e) => setBio(e.target.value)} maxLength={280} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="URL do avatar (opcional)" value={avatarUrl} onChange={(e) => setAvatarUrl(e.target.value)} placeholder="https://..." />
        <Input label="URL do banner (opcional)" value={bannerUrl} onChange={(e) => setBannerUrl(e.target.value)} placeholder="https://..." />
      </div>
      <div className="space-y-2">
        <span className="block text-sm font-medium text-[#d7dbe0]">Plataformas favoritas</span>
        <div className="flex flex-wrap gap-2">
          {PLATFORMS.map((p) => {
            const active = platforms.includes(p);
            return (
              <button type="button" key={p} onClick={() => togglePlatform(p)}
                className={`px-3 py-2 text-sm border transition-colors ${active ? "bg-primary/12 border-primary/40 text-primary" : "bg-[#121318] border-border text-muted hover:text-foreground"}`}>
                {p}
              </button>
            );
          })}
        </div>
      </div>
      <div className="space-y-3 border-t border-border pt-4">
        <label className="flex items-center gap-3 text-sm text-[#d7dbe0]">
          <input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} className="accent-[#b4ff39]" />
          Perfil público
        </label>
        <label className="flex items-center gap-3 text-sm text-[#d7dbe0]">
          <input type="checkbox" checked={libraryPublic} onChange={(e) => setLibraryPublic(e.target.checked)} className="accent-[#b4ff39]" />
          Biblioteca pública
        </label>
      </div>
      {error && <p className="text-sm text-[#ff8a93]">{error}</p>}
      {msg && <p className="text-sm text-primary">{msg}</p>}
      <Button type="submit" loading={loading}>Salvar alterações</Button>
    </form>
  );
}
