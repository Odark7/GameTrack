import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isMissingTableError } from "@/lib/activities";
import { encryptToken, isTokenEncryptionConfigured } from "@/lib/token-crypto";
import {
  exchangeOAuthCode,
  fetchOAuthIdentity,
  isOAuthPlatformConfigured,
  type OAuthPlatform,
} from "@/lib/integrations/oauth";

function appUrl(request: Request): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) return configured.replace(/\/$/, "");
  return new URL(request.url).origin;
}

function redirect(request: Request, params: Record<string, string>) {
  const url = new URL("/atividades", appUrl(request));
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  return NextResponse.redirect(url);
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const providerError = searchParams.get("error_description") || searchParams.get("error");

  if (providerError) {
    return redirect(request, { erro: `O provedor recusou a conexão: ${providerError}` });
  }

  const stored = request.cookies.get("activities_oauth_state")?.value;
  const [storedPlatform, storedState] = (stored ?? "").split(":");
  if (!code || !state || !storedState || storedState !== state) {
    return redirect(request, { erro: "Sessão OAuth inválida ou expirada. Tente conectar novamente." });
  }

  const platform = storedPlatform as OAuthPlatform;
  if (platform !== "discord" && platform !== "twitch") {
    return redirect(request, { erro: "Plataforma OAuth inválida." });
  }
  if (!isOAuthPlatformConfigured(platform)) {
    return redirect(request, { erro: "Integração OAuth não configurada no servidor." });
  }
  if (!isTokenEncryptionConfigured()) {
    return redirect(request, { erro: "ACTIVITIES_TOKEN_SECRET não configurado no servidor." });
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return redirect(request, { erro: "Faça login novamente para concluir a conexão." });

    const redirectUri = `${appUrl(request)}/api/activities/callback`;
    const tokens = await exchangeOAuthCode(platform, code, redirectUri);
    const identity = await fetchOAuthIdentity(platform, tokens.accessToken);

    const { error } = await supabase.from("connected_accounts").upsert(
      {
        user_id: user.id,
        platform,
        platform_user_id: identity.platformUserId,
        platform_username: identity.username,
        avatar_url: identity.avatarUrl,
        profile_url: identity.profileUrl,
        access_token_encrypted: encryptToken(tokens.accessToken),
        refresh_token_encrypted: tokens.refreshToken ? encryptToken(tokens.refreshToken) : null,
        token_expires_at: tokens.expiresAt,
        scopes: tokens.scopes,
        status: "connected",
        last_sync_at: new Date().toISOString(),
        last_error: null,
        metadata: { oauth: true },
      },
      { onConflict: "user_id,platform" }
    );

    if (error) {
      if (isMissingTableError(error)) {
        return redirect(request, {
          erro: "As tabelas de Atividades ainda não existem. Rode 0003_activities.sql no Supabase.",
        });
      }
      return redirect(request, { erro: error.message });
    }

    const response = redirect(request, { conectado: platform });
    response.cookies.set("activities_oauth_state", "", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/api/activities",
      maxAge: 0,
    });
    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erro ao concluir a conexão OAuth.";
    return redirect(request, { erro: message });
  }
}
