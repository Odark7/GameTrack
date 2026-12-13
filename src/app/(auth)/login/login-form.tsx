"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function LoginForm({ next }: { next?: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const supabase = createClient();
      let { error } = await supabase.auth.signInWithPassword({ email, password });
      const notConfirmed = error?.code === "email_not_confirmed" || /not confirmed/i.test(error?.message ?? "");
      if (notConfirmed) {
        const res = await fetch("/api/auth/confirm", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          setError(typeof json.error === "string" ? json.error : "Não foi possível ativar a conta.");
          return;
        }
        const retry = await supabase.auth.signInWithPassword({ email, password });
        error = retry.error;
      }
      if (error) {
        setError(error.message === "Invalid login credentials" ? "Email ou senha incorretos." : error.message);
        return;
      }
      router.push(next && next.startsWith("/") ? next : "/home");
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Erro ao entrar.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <Input label="Email" type="email" name="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@exemplo.com" required autoComplete="email" />
      <div className="space-y-1.5">
        <Input label="Senha" type="password" name="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Sua senha" required autoComplete="current-password" />
        <div className="flex justify-end">
          <Link href="/recuperar-senha" className="text-xs text-primary hover:text-primary-hover">Esqueceu a senha?</Link>
        </div>
      </div>
      {error && <p className="text-sm text-[#ff8a93]">{error}</p>}
      <Button type="submit" className="w-full" loading={loading}>Entrar</Button>
      <p className="text-sm text-muted text-center">
        Não tem uma conta?{" "}
        <Link href="/cadastro" className="text-primary hover:text-primary-hover font-medium">Criar conta</Link>
      </p>
    </form>
  );
}
