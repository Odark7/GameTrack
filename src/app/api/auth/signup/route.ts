import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isAlreadyRegistered } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const email = String(body?.email ?? "").trim().toLowerCase();
    const password = String(body?.password ?? "");
    const displayName = String(body?.displayName ?? "").trim();

    if (!email || !email.includes("@")) {
      return NextResponse.json({ error: "Informe um email válido." }, { status: 400 });
    }
    if (password.length < 6) {
      return NextResponse.json({ error: "A senha precisa ter pelo menos 6 caracteres." }, { status: 400 });
    }
    if (displayName.length < 2) {
      return NextResponse.json({ error: "Informe um nome de exibição." }, { status: 400 });
    }

    const supabase = await createClient();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { display_name: displayName } },
    });

    if (error) {
      if (isAlreadyRegistered(error.message)) {
        return NextResponse.json(
          { error: "Este email já está cadastrado. Entre na sua conta." },
          { status: 409 }
        );
      }
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    // O Supabase não revela se o email já existe: nesse caso devolve um usuário
    // "fantasma" sem identities. Tratamos como conta já cadastrada.
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      return NextResponse.json(
        { error: "Este email já está cadastrado. Entre na sua conta." },
        { status: 409 }
      );
    }

    return NextResponse.json({ ok: true, requiresConfirmation: !data.session });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "Erro ao criar conta.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
