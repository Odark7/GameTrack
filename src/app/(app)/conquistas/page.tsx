import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";
import { Trophy, Lock, Star, Gamepad2, Clock, MessageSquare, Users } from "lucide-react";

export const metadata: Metadata = { title: "Conquistas" };

const ICONS: Record<string, any> = { gamepad: Gamepad2, trophy: Trophy, star: Star, clock: Clock, message: MessageSquare, users: Users };

export default async function ConquistasPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const supabase = await createClient();

  const [{ data: achievements }, { data: unlocked }, { count: completedCount }, { count: gamesCount }, { count: reviewsCount }] = await Promise.all([
    supabase.from("achievements").select("*").order("key"),
    supabase.from("user_achievements").select("achievement_key,unlocked_at").eq("user_id", user.id),
    supabase.from("user_games").select("id", { count: "exact", head: true }).eq("user_id", user.id).eq("status", "completed"),
    supabase.from("user_games").select("id", { count: "exact", head: true }).eq("user_id", user.id),
    supabase.from("user_games").select("id", { count: "exact", head: true }).eq("user_id", user.id).not("review", "is", null),
  ]);

  const unlockedMap = new Map((unlocked ?? []).map((u: any) => [u.achievement_key, u.unlocked_at]));
  // compute simple progress for known keys
  const progressFor = (key: string) => {
    if (key === "first_game") return Math.min(1, gamesCount ?? 0);
    if (key === "first_completed") return Math.min(1, completedCount ?? 0);
    if (key === "ten_completed") return Math.min(10, completedCount ?? 0);
    if (key === "fifty_completed") return Math.min(50, completedCount ?? 0);
    if (key === "first_review") return Math.min(1, reviewsCount ?? 0);
    if (key === "hundred_hours") return 0; // needs hours sum; shown as locked unless unlocked
    return 0;
  };
  const targetFor = (key: string) => {
    if (key === "ten_completed") return 10;
    if (key === "fifty_completed") return 50;
    if (key === "hundred_hours") return 100;
    return 1;
  };

  const list = (achievements ?? []) as any[];
  const unlockedCount = list.filter((a) => unlockedMap.has(a.key)).length;

  return (
    <div className="space-y-8">
      <div>
        <p className="text-[11px] font-bold tracking-[0.22em] uppercase text-primary mb-2">GameTrack</p>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight display-title">CONQUISTAS</h1>
        <p className="mt-3 text-muted max-w-2xl">Marcos da sua jornada. Desbloqueie conforme joga e usa a plataforma.</p>
      </div>

      <div className="card p-5 flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="h-12 w-12 flex items-center justify-center border border-primary/30 bg-primary/10 text-primary">
          <Trophy size={22} />
        </div>
        <div>
          <p className="text-2xl font-bold display-title">{unlockedCount} <span className="text-muted text-base font-medium">/ {list.length}</span></p>
          <p className="text-sm text-muted">conquistas desbloqueadas</p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {list.map((a) => {
          const isUnlocked = unlockedMap.has(a.key);
          const Icon = ICONS[a.icon] || Trophy;
          const target = targetFor(a.key);
          const progress = isUnlocked ? target : progressFor(a.key);
          const pct = Math.min(100, Math.round((progress / target) * 100));
          return (
            <div key={a.key} className={`card p-5 ${isUnlocked ? "border-primary/30" : "opacity-80"}`}>
              <div className="flex items-start gap-4">
                <div className={`h-11 w-11 shrink-0 flex items-center justify-center border ${isUnlocked ? "border-primary/40 bg-primary/10 text-primary" : "border-border bg-[#141519] text-muted-foreground"}`}>
                  {isUnlocked ? <Icon size={20} /> : <Lock size={18} />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-foreground">{a.name}</p>
                  <p className="mt-1 text-sm text-muted">{a.description}</p>
                  <div className="mt-3">
                    <div className="flex justify-between text-[11px] text-muted-foreground mb-1">
                      <span>{isUnlocked ? "Desbloqueada" : "Progresso"}</span>
                      <span>{Math.min(progress, target)}/{target}</span>
                    </div>
                    <div className="h-1.5 bg-[#1a1c22]">
                      <div className="h-full bg-primary" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
