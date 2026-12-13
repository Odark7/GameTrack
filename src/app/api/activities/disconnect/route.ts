import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getPlatform } from "@/lib/platforms";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });

    const body = (await request.json().catch(() => ({}))) as { platform?: string };
    const platform = getPlatform(body.platform);
    if (!platform) return NextResponse.json({ error: "Plataforma inválida." }, { status: 400 });

    // Remove o vínculo e os tokens. O histórico de atividades/sessões é mantido,
    // pois account_id usa ON DELETE SET NULL.
    const { error } = await supabase
      .from("connected_accounts")
      .delete()
      .eq("user_id", user.id)
      .eq("platform", platform.id);

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });

    return NextResponse.json({ ok: true, platform: platform.id });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erro ao desconectar a conta.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
