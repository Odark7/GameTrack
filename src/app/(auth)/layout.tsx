import Link from "next/link";
import { Gamepad2 } from "lucide-react";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="p-6">
        <Link href="/" className="inline-flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center bg-primary text-[#111] [clip-path:polygon(8px_0,100%_0,100%_calc(100%-8px),calc(100%-8px)_100%,0_100%,0_8px)] shadow-[0_0_20px_rgba(180,255,57,0.2)]">
            <Gamepad2 size={20} />
          </div>
          <span className="text-xl font-bold tracking-tight display-title">Game<span className="text-primary">Track</span></span>
        </Link>
      </header>
      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md">{children}</div>
      </main>
      <footer className="p-6 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} GameTrack. Feito para jogadores.
      </footer>
    </div>
  );
}
