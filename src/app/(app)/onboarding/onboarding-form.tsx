"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { Profile } from "@/types/database";

const PLATFORMS = ["PC", "PlayStation 5", "PlayStation 4", "Xbox Series X|S", "Xbox One", "Nintendo Switch", "Mobile"];

export function OnboardingForm({ profile }: { profile: Profile }) {
  const router = useRouter();
  const [username, setUsername] = useState(profile.username || "");
  const [displayName, setDisplayName] = useState(profile.display_name || "");
  const [bio, setBio] = useState(profile.bio || "");
  const [platforms, setPlatforms] = useState<string[]>(profile.favorite_platforms || []);
  const [avatarUrl, setAvatarUrl] = useState(profile.avatar_url || "");
  const [bannerUrl, setBannerUrl] = useState(profile.banner_url || "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function togglePlatform(p: string) {
    setPlatforms((prev) => prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const uname = username.trim().toLowerCase();
    if (!/^[a-zA-Z0-9_]{3,24}$/.test(uname)) {
      setError("O nome de usuÃ¡rio deve ter 3-24 caracteres (letras, nÃºmeros ou _).");
      setLoading(false);
      return;
    }
    try {
      const supabase = createClient();
      // checa unicidade
      const { data: existing } = await supabase
        .from("profiles")
        .select("id")
        .ilike("username", uname)
        .neq("id", profile.id)
        .maybeSingle();
      if (existing) {
        setError("Esse nome de usuÃ¡rio jÃ¡ estÃ¡ em uso.");
        setLoading(false);
        return;
      }
      const { error } = await supabase.from("profiles").update({
        username: uname,
        display_name: displayName.trim() || uname,
        bio: bio.trim() || null,
        favorite_platforms: platforms,
        avatar_url: avatarUrl.trim() || null,
        banner_url: bannerUrl.trim() || null,
        profile_completed: true,
      }).eq("id", profile.id);
      if (error) { setError(error.message); return; }
      router.push("/home");
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Erro ao salvar perfil.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="card p-6 space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Nome de usuÃ¡rio *" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="seu_nick" required minLength={3} maxLength={24} hint="Ãšnico. Letras, nÃºmeros e _." />
        <Input label="Nome de exibiÃ§Ã£o" value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="Como quer ser chamado" maxLength={40} />
      </div>
      <Textarea label="Bio" value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Fale um pouco sobre vocÃª e os jogos que curte..." maxLength={280} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="URL da foto de perfil" value={avatarUrl} onChange={(e) => setAvatarUrl(e.target.value)} placeholder="https://..." hint="Cole uma URL de imagem (upload direto pode ser configurado no Supabase Storage)." />
        <Input label="URL do banner" value={bannerUrl} onChange={(e) => setBannerUrl(e.target.value)} placeholder="https://..." />
      </div>
      <div>
        <p className="block text-sm font-medium text-[#d7dbe0] mb-2">Plataformas que vocÃª usa</p>
        <div className="flex flex-wrap gap-2">
          {PLATFORMS.map((p) => {
            const active = platforms.includes(p);
            return (
              <button
                type="button"
                key={p}
                onClick={() => togglePlatform(p)}
                className={`px-3 py-1.5 rounded-lg text-sm border transition-colors ${active ? "bg-primary/15 text-[#d7cffd] border-primary/40" : "bg-[#0f1217] text-muted border-border hover:border-border-strong"}`}
              >
                {p}
              </button>
            );
          })}
        </div>
      </div>
      {error && <p className="text-sm text-[#ff8a93]">{error}</p>}
      <div className="flex items-center gap-3 pt-2">
        <Button type="submit" loading={loading}>Concluir perfil</Button>
        <p className="text-xs text-muted-foreground">VocÃª poderÃ¡ editar tudo depois.</p>
      </div>
    </form>
  );
}

