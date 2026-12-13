/**
 * Catálogo de plataformas da aba Atividades.
 *
 * Regra do projeto: nada de integração simulada. Em "Contas conectadas" só
 * aparecem plataformas com API/OAuth oficial (Steam, Discord, Twitch).
 * Plataformas sem API pública permanecem no catálogo apenas para o registro
 * manual de sessões, sempre marcadas como dados informados pelo usuário.
 */

export type PlatformCategory = "pc" | "console" | "other";
export type PlatformSupport = "steam" | "discord" | "twitch" | "manual";

export type PlatformDefinition = {
  id: string;
  name: string;
  category: PlatformCategory;
  support: PlatformSupport;
  /** Cor de marca usada em detalhes visuais. */
  color: string;
  /** Slug no Simple Icons (https://simpleicons.org). */
  icon: string;
  /** Resumo do que a API oficial entrega. */
  api: string;
  /** Limitação real, exibida na interface. */
  limitations: string;
  /** Texto de ajuda no formulário de conexão. */
  connectHint: string;
  docsUrl?: string;
};

export const PLATFORM_CATEGORIES: { id: PlatformCategory; label: string; description: string }[] = [
  { id: "pc", label: "PC", description: "Lojas e launchers de PC" },
  { id: "console", label: "Consoles", description: "PlayStation, Xbox e Nintendo" },
  { id: "other", label: "Outros", description: "Serviços e comunidades" },
];

export const PLATFORMS: PlatformDefinition[] = [
  {
    id: "steam",
    name: "Steam",
    category: "pc",
    support: "steam",
    color: "#66C0F4",
    icon: "steam",
    api: "API oficial Steam Web",
    limitations:
      "Usa a API oficial da Valve (jogos, horas, sessão atual e conquistas). Exige STEAM_API_KEY configurada no servidor e perfil Steam público.",
    connectHint: "Informe seu SteamID64 ou o link do seu perfil (steamcommunity.com/id/...).",
    docsUrl: "https://steamcommunity.com/dev",
  },
  {
    id: "epic",
    name: "Epic Games",
    category: "pc",
    support: "manual",
    color: "#F4F4F4",
    icon: "epicgames",
    api: "Sem API pública de histórico",
    limitations:
      "A Epic não oferece API pública de histórico de jogos para contas pessoais. O vínculo é manual e as sessões são registradas por você.",
    connectHint: "Informe seu nome de exibição da Epic para identificação.",
    docsUrl: "https://dev.epicgames.com/docs",
  },
  {
    id: "riot",
    name: "Riot Games",
    category: "pc",
    support: "manual",
    color: "#D32936",
    icon: "riotgames",
    api: "Sem API pública de jogador",
    limitations:
      "A Riot não expõe API pública de histórico de partidas por jogador fora do programa de produção. Registro manual.",
    connectHint: "Informe seu Riot ID (ex.: Nome#TAG).",
    docsUrl: "https://developer.riotgames.com/",
  },
  {
    id: "ubisoft",
    name: "Ubisoft Connect",
    category: "pc",
    support: "manual",
    color: "#0070FF",
    icon: "ubisoft",
    api: "Sem API pública de histórico",
    limitations:
      "A Ubisoft não disponibiliza API pública de atividades para contas pessoais. Vínculo e sessões manuais.",
    connectHint: "Informe seu nome de perfil da Ubisoft Connect.",
  },
  {
    id: "ea",
    name: "EA App",
    category: "pc",
    support: "manual",
    color: "#FF4747",
    icon: "ea",
    api: "Sem API pública de histórico",
    limitations:
      "A EA não oferece API pública de histórico de jogos para contas pessoais. Vínculo e sessões manuais.",
    connectHint: "Informe seu ID da EA.",
  },
  {
    id: "gog",
    name: "GOG",
    category: "pc",
    support: "manual",
    color: "#86328A",
    icon: "gogdotcom",
    api: "Sem API pública de histórico",
    limitations:
      "O GOG Galaxy não oferece API pública de histórico para terceiros. Vínculo e sessões manuais.",
    connectHint: "Informe seu nome de usuário do GOG.",
  },
  {
    id: "battlenet",
    name: "Battle.net",
    category: "pc",
    support: "manual",
    color: "#148EFF",
    icon: "battlenet",
    api: "Sem API pública de histórico",
    limitations:
      "A Blizzard não expõe API pública de histórico de jogos por conta. Vínculo e sessões manuais.",
    connectHint: "Informe seu BattleTag (ex.: Nome#1234).",
  },
  {
    id: "xbox-pc",
    name: "Xbox (PC)",
    category: "pc",
    support: "manual",
    color: "#107C10",
    icon: "xbox",
    api: "Sem API pública de histórico",
    limitations:
      "O Xbox app no PC não oferece API pública de histórico de jogos. Vínculo e sessões manuais.",
    connectHint: "Informe seu gamertag do Xbox.",
  },
  {
    id: "psn",
    name: "PlayStation Network",
    category: "console",
    support: "manual",
    color: "#0070D1",
    icon: "playstation",
    api: "Sem API pública de troféus",
    limitations:
      "A Sony não disponibiliza API pública de troféus/histórico para aplicações de terceiros. Vínculo e sessões manuais.",
    connectHint: "Informe seu PSN ID.",
    docsUrl: "https://www.playstation.com/",
  },
  {
    id: "xbox-live",
    name: "Xbox Live",
    category: "console",
    support: "manual",
    color: "#107C10",
    icon: "xbox",
    api: "Sem API pública de histórico",
    limitations:
      "O histórico Xbox Live é acessível apenas por parceiros do programa Xbox. Vínculo e sessões manuais.",
    connectHint: "Informe seu gamertag.",
  },
  {
    id: "nintendo",
    name: "Nintendo",
    category: "console",
    support: "manual",
    color: "#E60012",
    icon: "nintendoswitch",
    api: "Sem API pública de histórico",
    limitations:
      "A Nintendo não oferece API pública de atividades para contas pessoais. Vínculo e sessões manuais.",
    connectHint: "Informe seu nickname da Nintendo.",
  },
  {
    id: "roblox",
    name: "Roblox",
    category: "other",
    support: "manual",
    color: "#E2231A",
    icon: "roblox",
    api: "Sem API pública de histórico",
    limitations:
      "A API pública do Roblox não expõe histórico de jogos por usuário de forma estável. Vínculo e sessões manuais.",
    connectHint: "Informe seu nome de usuário do Roblox.",
    docsUrl: "https://create.roblox.com/docs",
  },
  {
    id: "minecraft",
    name: "Minecraft",
    category: "other",
    support: "manual",
    color: "#62B47A",
    icon: "minecraft",
    api: "Sem API pública de sessões",
    limitations:
      "Não há API pública de sessões de jogo do Minecraft para contas pessoais. Vínculo e sessões manuais.",
    connectHint: "Informe seu nickname do Minecraft.",
  },
  {
    id: "discord",
    name: "Discord",
    category: "other",
    support: "discord",
    color: "#5865F2",
    icon: "discord",
    api: "OAuth oficial (identidade)",
    limitations:
      "O OAuth oficial identifica a conta, mas não expõe histórico de jogos. Presença em tempo real exigiria bot/gateway; sincronizamos apenas a identidade.",
    connectHint: "Conecte via OAuth oficial. Requer DISCORD_CLIENT_ID/SECRET no servidor.",
    docsUrl: "https://discord.com/developers/docs",
  },
  {
    id: "twitch",
    name: "Twitch",
    category: "other",
    support: "twitch",
    color: "#9146FF",
    icon: "twitch",
    api: "OAuth oficial (identidade)",
    limitations:
      "A API Helix identifica a conta e transmissões, mas não expõe histórico de jogos. Sincronizamos apenas a identidade; use o registro manual para sessões.",
    connectHint: "Conecte via OAuth oficial. Requer TWITCH_CLIENT_ID/SECRET no servidor.",
    docsUrl: "https://dev.twitch.tv/docs/api/",
  },
];

/**
 * Em "Contas conectadas" só entram plataformas com integração oficial real
 * (Steam Web API, Discord OAuth, Twitch OAuth). As demais não têm API pública
 * de histórico e, por isso, não aparecem para vínculo — continuam disponíveis
 * no registro manual de sessões.
 */
export const LINKABLE_PLATFORMS: PlatformDefinition[] = PLATFORMS.filter(
  (platform) => platform.support !== "manual"
);

export const LINKABLE_PLATFORM_CATEGORIES = PLATFORM_CATEGORIES.filter((category) =>
  LINKABLE_PLATFORMS.some((platform) => platform.category === category.id)
);

export const PLATFORM_MAP: Record<string, PlatformDefinition> = Object.fromEntries(
  PLATFORMS.map((platform) => [platform.id, platform])
);

export function getPlatform(id: string | null | undefined): PlatformDefinition | undefined {
  if (!id) return undefined;
  return PLATFORM_MAP[id];
}

export const SUPPORT_LABEL: Record<PlatformSupport, string> = {
  steam: "API oficial",
  discord: "OAuth oficial",
  twitch: "OAuth oficial",
  manual: "Vínculo manual",
};
