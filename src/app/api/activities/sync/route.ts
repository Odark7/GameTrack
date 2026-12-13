import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getPlatform } from "@/lib/platforms";
import { isMissingTableError } from "@/lib/activities";
import { decryptToken, encryptToken } from "@/lib/token-crypto";
import { isSteamConfigured, syncSteamAccount } from "@/lib/integrations/steam";
import {
  fetchOAuthIdentity,
  isOAuthPlatformConfigured,
  refreshOAuthToken,
  type OAuthPlatform,
} from "@/lib/integrations/oauth";

type AccountRow = {
  id: string;
  platform: string;
  platform_user_id: string | null;
  access_token_encrypted: string | null;
  refresh_token_encrypted: string | null;
  token_expires_at: string | null;
  metadata: Record<string, unknown> | null;
};

type SyncResult = {
  platform: string;
  status: "success" | "partial" | "error";
  message: string;
};

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });

    const body = (await request.json().catch(() => ({}))) as { platform?: string };
    const requestedPlatform = body.platform?.trim() || null;

    let query = supabase
      .from("connected_accounts")
      .select(
        "id,platform,platform_user_id,access_token_encrypted,refresh_token_encrypted,token_expires_at,metadata"
      )
      .eq("user_id", user.id)
      .eq("status", "connected");
    if (requestedPlatform) query = query.eq("platform", requestedPlatform);

    const { data: accounts, error: accountsError } = await query;
    if (accountsError) {
      if (isMissingTableError(accountsError)) {
        return NextResponse.json(
          {
            error:
              "As tabelas de Atividades ainda não existem no Supabase. Rode supabase/migrations/0003_activities.sql no SQL Editor.",
            code: "migration_required",
          },
          { status: 409 }
        );
      }
      return NextResponse.json({ error: accountsError.message }, { status: 400 });
    }

    const list = (accounts ?? []) as AccountRow[];
    if (list.length === 0) {
      return NextResponse.json({
        ok: true,
        results: [] as SyncResult[],
        message: "Nenhuma conta conectada para sincronizar.",
      });
    }

    const results: SyncResult[] = [];

    const log = async (accountId: string, platform: string, status: SyncResult["status"], message: string) => {
      await supabase.from("activity_sync_logs").insert({
        user_id: user.id,
        account_id: accountId,
        platform,
        status,
        message,
      });
    };

    const markError = async (accountId: string, message: string) => {
      await supabase
        .from("connected_accounts")
        .update({ status: "error", last_error: message, last_sync_at: new Date().toISOString() })
        .eq("id", accountId)
        .eq("user_id", user.id);
    };

    for (const account of list) {
      const definition = getPlatform(account.platform);
      if (!definition) {
        const message = "Plataforma desconhecida.";
        await markError(account.id, message);
        await log(account.id, account.platform, "error", message);
        results.push({ platform: account.platform, status: "error", message });
        continue;
      }

      try {
        // ---------- Steam ----------
        if (definition.support === "steam") {
          if (!isSteamConfigured()) {
            const message = "STEAM_API_KEY não configurada no servidor. A sincronização automática está indisponível.";
            await markError(account.id, message);
            await log(account.id, "steam", "error", message);
            results.push({ platform: "steam", status: "error", message });
            continue;
          }
          if (!account.platform_user_id) {
            const message = "SteamID64 ausente. Desconecte e conecte a Steam novamente.";
            await markError(account.id, message);
            await log(account.id, "steam", "error", message);
            results.push({ platform: "steam", status: "error", message });
            continue;
          }

          const sync = await syncSteamAccount({
            supabase,
            userId: user.id,
            accountId: account.id,
            steamId: account.platform_user_id,
          });
          await log(account.id, "steam", "success", sync.message);
          results.push({ platform: "steam", status: "success", message: sync.message });
          continue;
        }

        // ---------- Discord / Twitch ----------
        if (definition.support === "discord" || definition.support === "twitch") {
          const oauthPlatform = definition.support as OAuthPlatform;
          if (!isOAuthPlatformConfigured(oauthPlatform)) {
            const message = `Integração desconfigurada no servidor (${definition.name}).`;
            await markError(account.id, message);
            await log(account.id, definition.id, "error", message);
            results.push({ platform: definition.id, status: "error", message });
            continue;
          }

          let accessToken = decryptToken(account.access_token_encrypted);
          if (!accessToken && account.refresh_token_encrypted) {
            const refreshToken = decryptToken(account.refresh_token_encrypted);
            if (refreshToken) {
              const renewed = await refreshOAuthToken(oauthPlatform, refreshToken);
              accessToken = renewed.accessToken;
              await supabase
                .from("connected_accounts")
                .update({
                  access_token_encrypted: encryptToken(renewed.accessToken),
                  refresh_token_encrypted: renewed.refreshToken
                    ? encryptToken(renewed.refreshToken)
                    : account.refresh_token_encrypted,
                  token_expires_at: renewed.expiresAt,
                  scopes: renewed.scopes,
                })
                .eq("id", account.id)
                .eq("user_id", user.id);
            }
          }

          if (!accessToken) {
            const message = `Token de ${definition.name} ausente. Reconecte a conta.`;
            await markError(account.id, message);
            await log(account.id, definition.id, "error", message);
            results.push({ platform: definition.id, status: "error", message });
            continue;
          }

          const expired =
            account.token_expires_at && new Date(account.token_expires_at).getTime() < Date.now();
          if (expired && account.refresh_token_encrypted) {
            const refreshToken = decryptToken(account.refresh_token_encrypted);
            if (refreshToken) {
              const renewed = await refreshOAuthToken(oauthPlatform, refreshToken);
              accessToken = renewed.accessToken;
              await supabase
                .from("connected_accounts")
                .update({
                  access_token_encrypted: encryptToken(renewed.accessToken),
                  refresh_token_encrypted: renewed.refreshToken
                    ? encryptToken(renewed.refreshToken)
                    : account.refresh_token_encrypted,
                  token_expires_at: renewed.expiresAt,
                  scopes: renewed.scopes,
                })
                .eq("id", account.id)
                .eq("user_id", user.id);
            }
          }

          const identity = await fetchOAuthIdentity(oauthPlatform, accessToken);
          await supabase
            .from("connected_accounts")
            .update({
              platform_user_id: identity.platformUserId,
              platform_username: identity.username,
              avatar_url: identity.avatarUrl,
              profile_url: identity.profileUrl,
              status: "connected",
              last_error: null,
              last_sync_at: new Date().toISOString(),
            })
            .eq("id", account.id)
            .eq("user_id", user.id);

          const message = `Identidade de ${definition.name} sincronizada. A API oficial não expõe histórico de jogos — registre sessões manualmente.`;
          await log(account.id, definition.id, "partial", message);
          results.push({ platform: definition.id, status: "partial", message });
          continue;
        }

        // ---------- Contas manuais ----------
        await supabase
          .from("connected_accounts")
          .update({ last_sync_at: new Date().toISOString(), last_error: null, status: "connected" })
          .eq("id", account.id)
          .eq("user_id", user.id);
        const message = `${definition.name}: vínculo manual ativo. Sem API oficial de histórico — use o registro manual de sessões.`;
        await log(account.id, definition.id, "partial", message);
        results.push({ platform: definition.id, status: "partial", message });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Erro ao sincronizar.";
        await markError(account.id, message);
        await log(account.id, account.platform, "error", message);
        results.push({ platform: account.platform, status: "error", message });
      }
    }

    return NextResponse.json({ ok: true, results });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erro ao sincronizar atividades.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
