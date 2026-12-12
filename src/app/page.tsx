import Link from "next/link";
import { Gamepad2, Library, Users, BarChart3, MessageSquare, Trophy, ArrowRight, Star } from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-[#09090c]/90 backdrop-blur-md sticky top-0 z-20">
        <div className="container-app flex h-18 items-center justify-between py-3">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center bg-primary text-[#111] [clip-path:polygon(8px_0,100%_0,100%_calc(100%-8px),calc(100%-8px)_100%,0_100%,0_8px)] shadow-[0_0_20px_rgba(180,255,57,0.2)]">
              <Gamepad2 size={20} />
            </div>
            <div>
              <span className="block text-xl font-bold tracking-tight display-title leading-none">Game<span className="text-primary">Track</span></span>
              <span className="block text-[10px] tracking-[0.22em] text-muted-foreground uppercase mt-1">Rede social gamer</span>
            </div>
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/login" className="px-4 py-2 text-sm font-semibold tracking-wide text-muted hover:text-foreground transition-colors">Entrar</Link>
            <Link href="/cadastro" className="inline-flex h-10 items-center bg-primary px-5 text-sm font-bold text-[#111] hover:bg-primary-hover transition-colors [clip-path:polygon(10px_0,100%_0,100%_calc(100%-10px),calc(100%-10px)_100%,0_100%,0_10px)]">
              Criar conta
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden border-b border-border min-h-[78vh] flex items-center">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_55%_at_70%_30%,rgba(180,255,57,0.12),transparent_60%)]" />
          <div className="absolute inset-0 bg-[linear-gradient(115deg,#09090c_20%,rgba(9,9,12,0.82)_55%,rgba(9,9,12,0.45)_100%)]" />
          <div className="absolute right-0 top-0 h-full w-[45%] hidden lg:block opacity-20" style={{backgroundImage:"linear-gradient(135deg, transparent 25%, rgba(180,255,57,0.08) 25%, rgba(180,255,57,0.08) 50%, transparent 50%, transparent 75%, rgba(180,255,57,0.08) 75%)", backgroundSize:"24px 24px"}} />
          <div className="container-app relative py-20 sm:py-28">
            <div className="max-w-3xl">
              <p className="inline-flex items-center gap-2 border border-primary/30 bg-primary/8 px-3 py-1.5 text-[11px] font-bold tracking-[0.22em] uppercase text-primary mb-7">
                <span className="h-1.5 w-1.5 bg-primary shadow-[0_0_8px_#b4ff39]" /> A rede social feita para jogadores
              </p>
              <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold tracking-tight text-balance leading-[0.95] display-title">
                <span className="block text-foreground">Trackeie.</span>
                <span className="block text-primary">Jogue.</span>
                <span className="block text-foreground">Compartilhe.</span>
              </h1>
              <p className="mt-7 max-w-xl text-base sm:text-lg text-muted leading-relaxed">
                Sua biblioteca gamer, seu perfil, seus amigos e suas conquistas — em um só lugar. Registre cada jogo zerado e construa sua história.
              </p>
              <div className="mt-10 flex flex-wrap items-center gap-4">
                <Link href="/cadastro" className="inline-flex h-12 items-center gap-2 bg-primary px-7 text-sm font-bold tracking-wide text-[#111] hover:bg-primary-hover transition-colors [clip-path:polygon(12px_0,100%_0,100%_calc(100%-12px),calc(100%-12px)_100%,0_100%,0_12px)] shadow-[0_0_0_1px_rgba(180,255,57,0.35),0_10px_30px_rgba(180,255,57,0.12)]">
                  Criar minha conta <ArrowRight size={16} />
                </Link>
                <Link href="/explorar" className="inline-flex h-12 items-center gap-2 border border-border-strong bg-transparent px-7 text-sm font-bold tracking-wide text-foreground hover:border-primary/50 hover:text-primary transition-colors [clip-path:polygon(12px_0,100%_0,100%_calc(100%-12px),calc(100%-12px)_100%,0_100%,0_12px)]">
                  Explorar jogos
                </Link>
              </div>
              <div className="mt-10 flex flex-wrap gap-6 text-xs tracking-[0.16em] uppercase text-muted-foreground">
                <span className="inline-flex items-center gap-2"><span className="h-px w-6 bg-primary/60" />Biblioteca</span>
                <span className="inline-flex items-center gap-2"><span className="h-px w-6 bg-primary/60" />Reviews</span>
                <span className="inline-flex items-center gap-2"><span className="h-px w-6 bg-primary/60" />Amigos</span>
                <span className="inline-flex items-center gap-2"><span className="h-px w-6 bg-primary/60" />Conquistas</span>
              </div>
            </div>
          </div>
        </section>

        <section className="container-app py-16 sm:py-20">
          <div className="mb-10">
            <p className="text-[11px] font-bold tracking-[0.24em] uppercase text-primary mb-3">Recursos</p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight display-title">Tudo o que seu perfil gamer precisa</h2>
            <p className="mt-3 text-muted max-w-2xl">Uma plataforma completa para organizar, descobrir e compartilhar sua vida gamer.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { icon: Library, title: "Biblioteca pessoal", desc: "Organize seus jogos em Zerados, Jogando, Quero jogar e Dropados. Com notas, horas e reviews." },
              { icon: Users, title: "Amigos e comunidade", desc: "Siga amigos, compare bibliotecas, veja o que estão jogando e compartilhe conquistas." },
              { icon: BarChart3, title: "Estatísticas reais", desc: "Gráficos de gêneros, plataformas, horas jogadas e seu histórico de jogos zerados." },
              { icon: MessageSquare, title: "Chat em tempo real", desc: "Converse no chat global, em salas por jogo ou em mensagens privadas com amigos." },
              { icon: Trophy, title: "Conquistas", desc: "Desbloqueie marcos da plataforma conforme você joga, avalia e interage." },
              { icon: Gamepad2, title: "Catálogo gigante", desc: "Pesquise qualquer jogo com capas e informações reais via integração com a IGDB." },
            ].map((f) => {
              const Icon = f.icon;
              return (
                <div key={f.title} className="card p-6 hover:border-primary/30 transition-all duration-200 group relative overflow-hidden">
                  <div className="absolute top-0 left-0 h-[2px] w-0 bg-primary group-hover:w-full transition-all duration-300" />
                  <div className="mb-4 flex h-11 w-11 items-center justify-center bg-primary/10 text-primary border border-primary/20 [clip-path:polygon(8px_0,100%_0,100%_calc(100%-8px),calc(100%-8px)_100%,0_100%,0_8px)]">
                    <Icon size={20} />
                  </div>
                  <h3 className="font-bold text-foreground display-title text-lg">{f.title}</h3>
                  <p className="mt-2 text-sm text-muted leading-relaxed">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        <section className="border-t border-border bg-[linear-gradient(90deg,rgba(180,255,57,0.06),transparent_40%)]">
          <div className="container-app py-16 sm:py-20 flex flex-col items-start gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-[11px] font-bold tracking-[0.24em] uppercase text-primary mb-3">Comece agora</p>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight display-title">Pronto para montar seu <span className="text-primary">perfil gamer</span>?</h2>
              <p className="mt-3 text-muted">Crie sua conta grátis e comece a registrar sua jornada.</p>
            </div>
            <Link href="/cadastro" className="inline-flex h-12 items-center gap-2 bg-primary px-7 text-sm font-bold tracking-wide text-[#111] hover:bg-primary-hover transition-colors shrink-0 [clip-path:polygon(12px_0,100%_0,100%_calc(100%-12px),calc(100%-12px)_100%,0_100%,0_12px)]">
              Criar conta grátis <ArrowRight size={16} />
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-border py-8">
        <div className="container-app flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <Gamepad2 size={16} className="text-primary" />
            <span className="font-medium text-muted">GameTrack</span>
          </div>
          <p>Feito para jogadores. Dados de jogos por IGDB.</p>
        </div>
      </footer>
    </div>
  );
}
