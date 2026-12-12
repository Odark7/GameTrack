import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { Profile } from "@/types/database";

export async function getCurrentUser() {
  if (!isSupabaseConfigured()) return null;
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    return user;
  } catch {
    return null;
  }
}

export async function getCurrentProfile(): Promise<Profile | null> {
  if (!isSupabaseConfigured()) return null;
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();
    if (data) return data as Profile;

    // Perfil ausente (ex.: conta criada antes da migration/trigger). Cria um perfil mínimo.
    const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
    const displayName =
      (typeof meta.display_name === "string" && meta.display_name.trim()) ||
      (typeof meta.full_name === "string" && meta.full_name.trim()) ||
      (user.email ? user.email.split("@")[0] : "Jogador");
    const { data: created } = await supabase
      .from("profiles")
      .upsert({ id: user.id, display_name: displayName, profile_completed: false }, { onConflict: "id" })
      .select("*")
      .single();
    if (created) return created as Profile;

    // Fallback: retorna perfil mínimo em memória para não derrubar a navegação.
    return {
      id: user.id,
      username: null,
      display_name: displayName,
      bio: null,
      avatar_url: null,
      banner_url: null,
      favorite_platforms: [],
      favorite_game_ids: [],
      is_public: true,
      library_public: true,
      profile_completed: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    } as Profile;
  } catch {
    return null;
  }
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) throw new Error("Nao autenticado");
  return user;
}
