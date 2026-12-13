import { createClient } from "@supabase/supabase-js";

export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export function isEmailNotConfirmed(error: { code?: string; message?: string } | null | undefined) {
  if (!error) return false;
  return error.code === "email_not_confirmed" || /not confirmed/i.test(error.message ?? "");
}

export function isAlreadyRegistered(message: string) {
  return /already|registered|exists|duplicate/i.test(message);
}

/** Confirma o email somente se a senha da conta estiver correta. */
export async function confirmAccountWithPassword(email: string, password: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const admin = createAdminClient();
  if (!url || !anonKey || !admin) {
    return { ok: false as const, error: "Ativação automática indisponível. Defina SUPABASE_SERVICE_ROLE_KEY no servidor." };
  }

  const probe = createClient(url, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const attempt = await probe.auth.signInWithPassword({ email, password });
  if (attempt.data.session) return { ok: true as const };
  if (!isEmailNotConfirmed(attempt.error)) {
    return { ok: false as const, error: attempt.error?.message || "Não foi possível entrar." };
  }

  const link = await admin.auth.admin.generateLink({ type: "magiclink", email });
  const userId = link.data.user?.id;
  if (!userId) {
    return { ok: false as const, error: link.error?.message || "Não foi possível localizar a conta." };
  }
  const updated = await admin.auth.admin.updateUserById(userId, { email_confirm: true });
  if (updated.error) return { ok: false as const, error: updated.error.message };
  return { ok: true as const };
}
