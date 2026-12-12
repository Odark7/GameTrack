import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { type GameStatus } from "@/lib/constants";
import { LibraryClient } from "./library-client";

export const metadata: Metadata = { title: "Minha biblioteca" };

export default async function BibliotecaPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; sort?: string; genre?: string }> }) {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");
  const sp = await searchParams;
  const status = (sp.status && ["playing","completed","dropped","want_to_play"].includes(sp.status)) ? sp.status as GameStatus : "all";

  type LibraryItem = {
    id: string; status: GameStatus; rating: number | null; hours_played: number | null;
    platform: string | null; is_favorite: boolean; review: string | null; updated_at: string;
    created_at: string; started_at: string | null; finished_at: string | null;
    game: { id: number; name: string; cover_url: string | null; genres: string[] | null; first_release_date: string | null; rating: number | null } | null;
  };
  let items: LibraryItem[] = [];
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const { data } = await supabase
      .from("user_games")
      .select("id,status,rating,hours_played,platform,is_favorite,review,updated_at,created_at,started_at,finished_at,game:games(id,name,cover_url,genres,first_release_date,rating)")
      .eq("user_id", profile.id)
      .order("updated_at", { ascending: false });
    items = (data as unknown as LibraryItem[]) || [];
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Minha biblioteca</h1>
        <p className="mt-2 text-muted">Organize seus jogos, registre seu progresso e avalie suas experiências.</p>
      </div>
      <LibraryClient initialItems={items} initialStatus={status} initialQuery={sp.q || ""} />
    </div>
  );
}
