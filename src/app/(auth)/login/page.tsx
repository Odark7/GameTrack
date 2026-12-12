import type { Metadata } from "next";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Entrar" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string; message?: string }> }) {
  const sp = await searchParams;
  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight">Bem-vindo de volta</h1>
        <p className="mt-2 text-sm text-muted">Entre para acompanhar sua biblioteca e ver o que seus amigos estão jogando.</p>
      </div>
      {sp.error && (
        <div className="mb-4 rounded-lg border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-[#ff9aa2]">
          {sp.error}
        </div>
      )}
      {sp.message && (
        <div className="mb-4 rounded-lg border border-[#3dd6a3]/30 bg-[#3dd6a3]/10 px-4 py-3 text-sm text-[#8ee6c8]">
          {sp.message}
        </div>
      )}
      <LoginForm next={sp.next} />
    </div>
  );
}
