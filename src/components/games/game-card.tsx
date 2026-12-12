import Link from "next/link";
import { Star, Gamepad2 } from "lucide-react";
import { cn } from "@/lib/utils";

export interface GameCardData {
  id: number;
  name: string;
  cover_url?: string | null;
  cover_thumb_url?: string | null;
  rating?: number | null;
  genres?: string[] | null;
  first_release_date?: string | null;
}

export function GameCard({ game, className }: { game: GameCardData; className?: string }) {
  const year = game.first_release_date ? new Date(game.first_release_date).getFullYear() : null;
  return (
    <Link href={`/jogos/${game.id}`} className={cn("group block", className)}>
      <div className="relative aspect-[3/4] overflow-hidden bg-[#181a1f] border border-border group-hover:border-primary/60 group-hover:shadow-[0_0_0_1px_rgba(180,255,57,0.2),0_20px_40px_rgba(0,0,0,0.45)] transition-all duration-200 group-hover:-translate-y-1">
        {game.cover_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={game.cover_url} alt={game.name} className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]" loading="lazy" />
        ) : (
          <div className="h-full w-full flex flex-col items-center justify-center gap-2 text-muted p-4 bg-[linear-gradient(180deg,#1a2014_0%,#121316_45%,#0d0e11_100%)]">
            <div className="absolute inset-0 bg-grid opacity-25" />
            <Gamepad2 size={28} className="text-primary/35" />
            <span className="text-xs text-center line-clamp-2 relative">{game.name}</span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/5 to-transparent opacity-80" />
        <div className="absolute top-0 left-0 right-0 h-[2px] bg-primary scale-x-0 group-hover:scale-x-100 transition-transform origin-left" />
        {game.rating != null && (
          <div className="absolute top-2 right-2">
            <span className="inline-flex items-center gap-1 bg-black/70 border border-white/10 px-1.5 py-0.5 text-[10px] font-bold text-[#ffcc4d]">
              <Star size={9} className="fill-current" /> {Number(game.rating).toFixed(1)}
            </span>
          </div>
        )}
        <div className="absolute bottom-0 left-0 right-0 p-3">
          <h3 className="text-sm font-semibold text-white leading-snug line-clamp-2">{game.name}</h3>
          <div className="mt-1 flex items-center gap-2 text-[10px] text-white/60">
            {year && <span>{year}</span>}
            {game.genres?.[0] && <span className="truncate">{game.genres[0]}</span>}
          </div>
        </div>
      </div>
    </Link>
  );
}
