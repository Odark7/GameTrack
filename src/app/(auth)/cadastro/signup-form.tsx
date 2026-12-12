"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function SignupForm() {
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const supabase = createClient();
      const origin = window.location.origin;
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${origin}/auth/callback?next=/onboarding`,
          data: { display_name: displayName },
        },
      });
      if (error) {
        setError(error.message);
        return;
      }
      setDone(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Erro ao criar conta.");
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <div className="card p-6 space-y-3">
        <h2 className="font-semibold text-foreground">Confirme seu email</h2>
        <p className="text-sm text-muted leading-relaxed">
          Enviamos um link de confirmação para <span className="text-foreground font-medium">{email}</span>.
          Abra o email para ativar sua conta e concluir seu perfil.
        </p>
        <p className="text-xs text-muted-foreground">Não recebeu? Verifique a caixa de spam ou tente novamente em alguns minutos.</p>
        <Link href="/login" className="inline-block text-sm text-primary hover:text-primary-hover font-medium">Voltar para o login</Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <Input label="Nome de exibição" name="displayName" value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="Como você quer ser chamado" required minLength={2} maxLength={40} />
      <Input label="Email" type="email" name="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@exemplo.com" required autoComplete="email" />
      <Input label="Senha" type="password" name="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Mínimo 6 caracteres" required minLength={6} autoComplete="new-password" />
      {error && <p className="text-sm text-[#ff8a93]">{error}</p>}
      <Button type="submit" className="w-full" loading={loading}>Criar conta</Button>
      <p className="text-xs text-muted-foreground leading-relaxed">
        Ao criar sua conta, você concorda em usar a plataforma com respeito à comunidade.
      </p>
      <p className="text-sm text-muted text-center">
        Já tem conta?{" "}
        <Link href="/login" className="text-primary hover:text-primary-hover font-medium">Entrar</Link>
      </p>
    </form>
  );
}
