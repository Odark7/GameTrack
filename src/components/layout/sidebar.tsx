"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home, Compass, Library, Users, MessageCircle, MessagesSquare,
  Newspaper, BarChart3, Trophy, Settings, ListChecks, Crown, BookOpen, LogOut, Activity
} from "lucide-react";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { LogoMark } from "@/components/brand/logo-mark";

const iconMap = {
  Home, Compass, Library, Users, MessageCircle, MessagesSquare,
  Newspaper, BarChart3, Trophy, Settings, ListChecks, Crown, BookOpen, Activity,
} as const;

const navItems = [
  { label: "Início", href: "/home", icon: "Home" },
  { label: "Explorar jogos", href: "/explorar", icon: "Compass" },
  { label: "Minha biblioteca", href: "/biblioteca", icon: "Library" },
  { label: "Atividades", href: "/atividades", icon: "Activity" },
  { label: "Amigos", href: "/amigos", icon: "Users" },
  { label: "Mensagens", href: "/mensagens", icon: "MessageCircle" },
  { label: "Chat global", href: "/chat", icon: "MessagesSquare" },
  { label: "Comunidade", href: "/comunidade", icon: "Newspaper" },
  { label: "Estatísticas", href: "/estatisticas", icon: "BarChart3" },
  { label: "Conquistas", href: "/conquistas", icon: "Trophy" },
  { label: "Listas", href: "/listas", icon: "ListChecks" },
  { label: "Ranking", href: "/ranking", icon: "Crown" },
  { label: "Diário", href: "/diario", icon: "BookOpen" },
  { label: "Configurações", href: "/configuracoes", icon: "Settings" },
] as const;

export function Sidebar({ className }: { className?: string }) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <aside className={cn("flex h-full w-[270px] flex-col border-r border-border bg-[#0a0b0e]", className)}>
      <div className="px-5 py-6 border-b border-border relative">
        <div className="absolute top-0 left-0 h-[2px] w-full bg-[linear-gradient(90deg,#b4ff39,rgba(180,255,57,0.1),transparent)]" />
        <div className="flex items-center gap-3">
          <LogoMark size={44} className="drop-shadow-[0_0_18px_rgba(180,255,57,0.28)]" />
          <div>
            <span className="block text-2xl font-bold tracking-tight text-foreground display-title leading-none">GAME<span className="text-primary">TRACK</span></span>
            <span className="block text-[10px] tracking-[0.28em] text-muted-foreground uppercase mt-1">Social para jogadores</span>
          </div>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
        {navItems.map((item) => {
          const Icon = iconMap[item.icon as keyof typeof iconMap] || Home;
          const active = pathname === item.href || (item.href !== "/home" && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "group flex items-center gap-3 px-3 py-2.5 text-sm font-semibold tracking-wide transition-all border border-transparent",
                active
                  ? "bg-primary/10 text-foreground border-primary/25 shadow-[inset_3px_0_0_#b4ff39]"
                  : "text-muted hover:bg-[#14161a] hover:text-foreground hover:border-border/80"
              )}
            >
              <Icon size={18} className={active ? "text-primary drop-shadow-[0_0_8px_rgba(180,255,57,0.35)]" : "group-hover:text-foreground"} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-3 border-t border-border">
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-3 px-3 py-2.5 text-sm font-semibold tracking-wide text-muted hover:bg-surface-hover hover:text-foreground transition-colors border border-transparent hover:border-border"
        >
          <LogOut size={18} />
          <span>Sair</span>
        </button>
      </div>
    </aside>
  );
}
