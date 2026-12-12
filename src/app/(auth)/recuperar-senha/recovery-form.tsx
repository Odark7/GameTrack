"use client";
import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function RecoveryForm() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const supabase = createClient();
      const origin = window.location.origin;
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${origin}/auth/callback?next=/configuracoes`,
      });
      if (error) { setError(error.message); return; }
      setSent(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Erro ao enviar email.");
    } finally {
      setLoading(false);
    }
  }

  if (sent) {
    return (
      <div className="card p-6 space-y-3">
        <h2 className="font-semibold">Email enviado</h2>
        <p className="text-sm text-muted">Se existir uma conta para <span className="text-foreground">{email}</span>, você receberá um link para redefinir a senha.</p>
        <Link href="/login" className="inline-block text-sm text-primary hover:text-primary-hover font-medium">Voltar para o login</Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@exemplo.com" required />
      {error && <p className="text-sm text-[#ff8a93]">{error}</p>}
      <Button type="submit" className="w-full" loading={loading}>Enviar link</Button>
      <p className="text-sm text-muted text-center"><Link href="/login" className="text-primary hover:text-primary-hover font-medium">Voltar para o login</Link></p>
    </form>
  );
}
