import { NextResponse } from "next/server";
import { confirmAccountWithPassword, isEmailNotConfirmed } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const email = String(body?.email ?? "").trim().toLowerCase();
    const password = String(body?.password ?? "");
    if (!email || !password) {
      return NextResponse.json({ error: "Informe email e senha." }, { status: 400 });
    }

    const result = await confirmAccountWithPassword(email, password);
    if (!result.ok) {
      const message = isEmailNotConfirmed({ message: result.error })
        ? "Não foi possível ativar a conta."
        : result.error === "Invalid login credentials"
          ? "Email ou senha incorretos."
          : result.error;
      return NextResponse.json({ error: message }, { status: 400 });
    }
    return NextResponse.json({ ok: true });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "Erro ao ativar a conta.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
