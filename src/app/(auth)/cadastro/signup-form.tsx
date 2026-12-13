"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function SignupForm() {
  const router = useRouter();
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, displayName }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(typeof json.error === "string" ? json.error : "Erro ao criar conta.");
        return;
      }

      const supabase = createClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
      if (signInError) {
        const message = /not confirmed/i.test(signInError.message)
          ? "Conta criada, mas o email ainda não foi confirmado. Verifique sua caixa de entrada."
          : signInError.message === "Invalid login credentials"
            ? "Conta criada, mas não foi possível entrar. Tente o login."
            : signInError.message;
        setError(message);
        return;
      }
      router.push("/onboarding");
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Erro ao criar conta.");
    } finally {
      setLoading(false);
    }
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
