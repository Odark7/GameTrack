export const APP_NAME = "GameTrack";

export const GAME_STATUS = {
  playing: { label: "Jogando", color: "#8ad7ff", badge: "bg-[#8ad7ff]/12 text-[#b7e8ff] border-[#8ad7ff]/30" },
  completed: { label: "Zerado", color: "#b4ff39", badge: "bg-[#b4ff39]/12 text-[#d7ff8a] border-[#b4ff39]/30" },
  dropped: { label: "Dropado", color: "#ff6a7a", badge: "bg-[#ff6a7a]/12 text-[#ffb0b8] border-[#ff6a7a]/30" },
  want_to_play: { label: "Quero jogar", color: "#ffcc4d", badge: "bg-[#ffcc4d]/12 text-[#ffe08a] border-[#ffcc4d]/30" },
} as const;

export type GameStatus = keyof typeof GAME_STATUS;

export const STATUS_ORDER: GameStatus[] = ["playing", "completed", "want_to_play", "dropped"];

export const PLATFORMS = [
  "PC",
  "PlayStation 5",
  "PlayStation 4",
  "Xbox Series X|S",
  "Xbox One",
  "Nintendo Switch",
  "Mobile",
  "Outro",
] as const;

export const NAV_ITEMS = [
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

export const LIBRARY_SUBNAV = [
  { label: "Todos", href: "/biblioteca", status: null },
  { label: "Jogando", href: "/biblioteca?status=playing", status: "playing" },
  { label: "Zerados", href: "/biblioteca?status=completed", status: "completed" },
  { label: "Quero jogar", href: "/biblioteca?status=want_to_play", status: "want_to_play" },
  { label: "Dropados", href: "/biblioteca?status=dropped", status: "dropped" },
] as const;
