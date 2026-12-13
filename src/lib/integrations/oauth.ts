/**
 * OAuth oficial de Discord e Twitch.
 * Estas duas APIs identificam a conta, mas NÃO expõem histórico de jogos —
 * a interface deixa essa limitação explícita.
 */

export type OAuthPlatform = "discord" | "twitch";

export type OAuthIdentity = {
  platformUserId: string;
  username: string;
  avatarUrl: string | null;
  profileUrl: string | null;
};

export type OAuthTokens = {
  accessToken: string;
  refreshToken: string | null;
  expiresAt: string | null;
  scopes: string[];
};

export function isDiscordConfigured(): boolean {
  return Boolean(process.env.DISCORD_CLIENT_ID && process.env.DISCORD_CLIENT_SECRET);
}

export function isTwitchConfigured(): boolean {
  return Boolean(process.env.TWITCH_CLIENT_ID && process.env.TWITCH_CLIENT_SECRET);
}

export function isOAuthPlatformConfigured(platform: OAuthPlatform): boolean {
  return platform === "discord" ? isDiscordConfigured() : isTwitchConfigured();
}

export function oauthEnvName(platform: OAuthPlatform): string {
  return platform === "discord" ? "DISCORD_CLIENT_ID/SECRET" : "TWITCH_CLIENT_ID/SECRET";
}

function discordClient() {
  const clientId = process.env.DISCORD_CLIENT_ID;
  const clientSecret = process.env.DISCORD_CLIENT_SECRET;
  if (!clientId || !clientSecret) throw new Error("DISCORD_CLIENT_ID/SECRET não configurados no servidor.");
  return { clientId, clientSecret };
}

function twitchClient() {
  const clientId = process.env.TWITCH_CLIENT_ID;
  const clientSecret = process.env.TWITCH_CLIENT_SECRET;
  if (!clientId || !clientSecret) throw new Error("TWITCH_CLIENT_ID/SECRET não configurados no servidor.");
  return { clientId, clientSecret };
}

export function buildOAuthUrl(platform: OAuthPlatform, state: string, redirectUri: string): string {
  if (platform === "discord") {
    const { clientId } = discordClient();
    const params = new URLSearchParams({
      client_id: clientId,
      response_type: "code",
      redirect_uri: redirectUri,
      scope: "identify",
      state,
      prompt: "consent",
    });
    return `https://discord.com/oauth2/authorize?${params.toString()}`;
  }

  const { clientId } = twitchClient();
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "user:read:email",
    state,
    force_verify: "true",
  });
  return `https://id.twitch.tv/oauth2/authorize?${params.toString()}`;
}

export async function exchangeOAuthCode(
  platform: OAuthPlatform,
  code: string,
  redirectUri: string
): Promise<OAuthTokens> {
  const isDiscord = platform === "discord";
  const { clientId, clientSecret } = isDiscord ? discordClient() : twitchClient();

  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    grant_type: "authorization_code",
    code,
    redirect_uri: redirectUri,
  });

  const endpoint = isDiscord
    ? "https://discord.com/api/oauth2/token"
    : "https://id.twitch.tv/oauth2/token";

  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });

  if (!response.ok) {
    throw new Error(`Falha ao trocar o código OAuth (${response.status}). Tente conectar novamente.`);
  }

  const json = (await response.json()) as {
    access_token?: string;
    refresh_token?: string;
    expires_in?: number;
    scope?: string[] | string;
  };

  if (!json.access_token) throw new Error("O provedor não retornou um token de acesso.");

  const scopes = Array.isArray(json.scope)
    ? json.scope
    : typeof json.scope === "string"
      ? json.scope.split(" ").filter(Boolean)
      : [];

  return {
    accessToken: json.access_token,
    refreshToken: json.refresh_token ?? null,
    expiresAt:
      typeof json.expires_in === "number" && json.expires_in > 0
        ? new Date(Date.now() + json.expires_in * 1000).toISOString()
        : null,
    scopes,
  };
}

export async function fetchOAuthIdentity(
  platform: OAuthPlatform,
  accessToken: string
): Promise<OAuthIdentity> {
  if (platform === "discord") {
    const response = await fetch("https://discord.com/api/users/@me", {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) {
      throw new Error("Token do Discord inválido ou expirado. Reconecte a conta.");
    }
    const user = (await response.json()) as {
      id: string;
      username?: string;
      global_name?: string | null;
      avatar?: string | null;
    };
    const name = user.global_name || user.username || "Usuário Discord";
    return {
      platformUserId: user.id,
      username: name,
      avatarUrl: user.avatar
        ? `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png?size=128`
        : null,
      profileUrl: `https://discord.com/users/${user.id}`,
    };
  }

  const { clientId } = twitchClient();
  const response = await fetch("https://api.twitch.tv/helix/users", {
    headers: { Authorization: `Bearer ${accessToken}`, "Client-Id": clientId },
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) {
    throw new Error("Token da Twitch inválido ou expirado. Reconecte a conta.");
  }
  const json = (await response.json()) as {
    data?: { id: string; login?: string; display_name?: string; profile_image_url?: string }[];
  };
  const user = json.data?.[0];
  if (!user) throw new Error("Conta da Twitch não encontrada.");
  return {
    platformUserId: user.id,
    username: user.display_name || user.login || "Usuário Twitch",
    avatarUrl: user.profile_image_url || null,
    profileUrl: user.login ? `https://www.twitch.tv/${user.login}` : null,
  };
}

export async function refreshOAuthToken(
  platform: OAuthPlatform,
  refreshToken: string
): Promise<OAuthTokens> {
  const isDiscord = platform === "discord";
  const { clientId, clientSecret } = isDiscord ? discordClient() : twitchClient();

  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    grant_type: "refresh_token",
    refresh_token: refreshToken,
  });

  const endpoint = isDiscord
    ? "https://discord.com/api/oauth2/token"
    : "https://id.twitch.tv/oauth2/token";

  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new Error("Não foi possível renovar o token. Reconecte a conta.");

  const json = (await response.json()) as {
    access_token?: string;
    refresh_token?: string;
    expires_in?: number;
    scope?: string[] | string;
  };
  if (!json.access_token) throw new Error("O provedor não retornou um token renovado.");

  const scopes = Array.isArray(json.scope)
    ? json.scope
    : typeof json.scope === "string"
      ? json.scope.split(" ").filter(Boolean)
      : [];

  return {
    accessToken: json.access_token,
    refreshToken: json.refresh_token ?? refreshToken,
    expiresAt:
      typeof json.expires_in === "number" && json.expires_in > 0
        ? new Date(Date.now() + json.expires_in * 1000).toISOString()
        : null,
    scopes,
  };
}
