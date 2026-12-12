"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, Bell, Menu, X } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import type { Profile } from "@/types/database";
import Link from "next/link";
import { Sidebar } from "./sidebar";

export function AppHeader({ profile }: { profile: Profile | null }) {
  const [q, setQ] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const router = useRouter();

  function onSearch(e: React.FormEvent) {
    e.preventDefault();
    const term = q.trim();
    if (!term) return;
    router.push(`/explorar?q=${encodeURIComponent(term)}`);
    setMobileOpen(false);
  }

  return (
    <>
      <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b border-border bg-[#09090c]/92 backdrop-blur-md px-4 sm:px-6">
        <div className="absolute bottom-0 left-0 h-[2px] w-28 bg-primary/70" />
        <button
          className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted hover:bg-surface-hover hover:text-foreground"
          onClick={() => setMobileOpen(true)}
          aria-label="Abrir menu"
        >
          <Menu size={20} />
        </button>

        <form onSubmit={onSearch} className="flex-1 max-w-xl">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar jogos ou jogadores..."
              className="h-10 w-full border border-border bg-[#121318] pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/60"
            />
          </div>
        </form>

        <div className="ml-auto flex items-center gap-2">
          <Link
            href="/configuracoes"
            className="inline-flex h-9 w-9 items-center justify-center text-muted hover:bg-surface-hover hover:text-primary border border-transparent hover:border-border relative"
            aria-label="Notificações"
          >
            <Bell size={18} />
          </Link>
          <Link href={profile?.username ? `/perfil/${profile.username}` : "/onboarding"} className="flex items-center gap-3 px-2 py-1.5 hover:bg-surface-hover border border-transparent hover:border-border transition-colors">
            <Avatar src={profile?.avatar_url} name={profile?.display_name || profile?.username} size={32} />
            <div className="hidden sm:block">
              <span className="block text-sm font-semibold text-foreground max-w-[140px] truncate leading-tight">
                {profile?.display_name || profile?.username || "Meu perfil"}
              </span>
              <span className="block text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Ver perfil</span>
            </div>
          </Link>
        </div>
      </header>

      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/60" onClick={() => setMobileOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-[280px] bg-[#0a0b0e] border-r border-border shadow-2xl">
            <div className="absolute top-3 right-3">
              <button onClick={() => setMobileOpen(false)} className="h-9 w-9 inline-flex items-center justify-center rounded-lg text-muted hover:bg-surface-hover">
                <X size={18} />
              </button>
            </div>
            <Sidebar className="w-full border-r-0" />
          </div>
        </div>
      )}
    </>
  );
}
