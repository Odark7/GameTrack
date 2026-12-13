import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getPlatform } from "@/lib/platforms";
import { isMissingTableError } from "@/lib/activities";
import { isTokenEncryptionConfigured } from "@/lib/token-crypto";
import { getSteamPlayer, isSteamConfigured, resolveSteamId } from "@/lib/integrations/steam";
import {
  buildOAuthUrl,
  isOAuthPlatformConfigured,
  oauthEnvName,
  type OAuthPlatform,
} from "@/lib/integrations/oauth";

function appUrl(request: Request): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) return configured.replace(/\/$/, "");
  return new URL(request.url).origin;
}

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });

    const body = (await request.json().catch(() => ({}))) as {
      platform?: string;
      identifier?: string;
    };
    const platform = getPlatform(body.platform);
    if (!platform) return NextResponse.json({ error: "Plataforma inválida." }, { status: 400 });

    // ---------------- Steam (API oficial) ----------------
    if (platform.support === "steam") {
      if (!isSteamConfigured()) {
        return NextResponse.json(
          {
            error:
              "A integração com a Steam ainda não está configurada no servidor. Defina STEAM_API_KEY no .env.local e na Vercel.",
            code: "not_configured",
          },
          { status: 400 }
        );
      }

      let steamId: string;
      try {
        steamId = await resolveSteamId(String(body.identifier ?? ""));
      } catch (error) {
        return NextResponse.json(
          { error: error instanceof Error ? error.message : "SteamID inválido." },
          { status: 400 }
        );
      }

      const player = await getSteamPlayer(steamId);
      const { data, error } = await supabase
        .from("connected_accounts")
        .upsert(
          {
            user_id: user.id,
            platform: "steam",
            platform_user_id: steamId,
            platform_username: player.personaname ?? `Steam ${steamId}`,
            avatar_url: player.avatarfull ?? player.avatar ?? null,
            profile_url: player.profileurl ?? null,
            status: "connected",
            last_error: null,
            metadata: {
              communityvisibilitystate: player.communityvisibilitystate ?? null,
              personastate: player.personastate ?? null,
            },
          },
          { onConflict: "user_id,platform" }
        )
        .select("id,platform,platform_username,status")
        .maybeSingle();

      if (error) {
        if (isMissingTableError(error)) {
          return NextResponse.json(
            {
              error:
                "As tabelas de Atividades ainda não existem no Supabase. Rode supabase/migrations/0003_activities.sql no SQL Editor.",
              code: "migration_required",
            },
            { status: 409 }
          );
        }
        return NextResponse.json({ error: error.message }, { status: 400 });
      }

      return NextResponse.json({
        ok: true,
        account: data,
        warning:
          player.communityvisibilitystate !== 3
            ? "Seu perfil Steam parece privado. Deixe os detalhes de jogo públicos para que a sincronização funcione."
            : undefined,
      });
    }

    // ---------------- Discord / Twitch (OAuth oficial) ----------------
    if (platform.support === "discord" || platform.support === "twitch") {
      const oauthPlatform = platform.support as OAuthPlatform;
      if (!isOAuthPlatformConfigured(oauthPlatform)) {
        return NextResponse.json(
          {
            error: `A integração com ${platform.name} não está configurada. Defina ${oauthEnvName(oauthPlatform)} no servidor.`,
            code: "not_configured",
          },
          { status: 400 }
        );
      }
      if (!isTokenEncryptionConfigured()) {
        return NextResponse.json(
          {
            error:
              "Defina ACTIVITIES_TOKEN_SECRET (mínimo 16 caracteres) para armazenar tokens com segurança antes de conectar via OAuth.",
            code: "not_configured",
          },
          { status: 400 }
        );
      }

      const state = crypto.randomBytes(24).toString("base64url");
      const redirectUri = `${appUrl(request)}/api/activities/callback`;
      const authUrl = buildOAuthUrl(oauthPlatform, state, redirectUri);

      const response = NextResponse.json({ ok: true, authUrl });
      response.cookies.set("activities_oauth_state", `${oauthPlatform}:${state}`, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/api/activities",
        maxAge: 600,
      });
      return response;
    }

    // ---------------- Vínculo manual (limitação declarada) ----------------
    const identifier = String(body.identifier ?? "").trim();
    if (identifier.length < 2) {
      return NextResponse.json(
        { error: "Informe um identificador da conta (nome de usuário, ID ou gamertag)." },
        { status: 400 }
      );
    }
    if (identifier.length > 80) {
      return NextResponse.json({ error: "Identificador muito longo." }, { status: 400 });
    }

    const { data, error } = await supabase
      .from("connected_accounts")
      .upsert(
        {
          user_id: user.id,
          platform: platform.id,
          platform_user_id: identifier,
          platform_username: identifier,
          status: "connected",
          last_sync_at: new Date().toISOString(),
          last_error: null,
          metadata: { manual: true },
        },
        { onConflict: "user_id,platform" }
      )
      .select("id,platform,platform_username,status")
      .maybeSingle();

    if (error) {
      if (isMissingTableError(error)) {
        return NextResponse.json(
          {
            error:
              "As tabelas de Atividades ainda não existem no Supabase. Rode supabase/migrations/0003_activities.sql no SQL Editor.",
            code: "migration_required",
          },
          { status: 409 }
        );
      }
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ ok: true, account: data });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erro ao conectar a conta.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
