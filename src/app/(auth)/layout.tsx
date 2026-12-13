import Link from "next/link";
import { LogoMark } from "@/components/brand/logo-mark";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="p-6">
        <Link href="/" className="inline-flex items-center gap-2.5">
          <LogoMark size={44} className="drop-shadow-[0_0_18px_rgba(180,255,57,0.24)]" />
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
