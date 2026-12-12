import type { Metadata } from "next";
import { RecoveryForm } from "./recovery-form";
export const metadata: Metadata = { title: "Recuperar senha" };
export default function RecoveryPage() {
  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight">Recuperar senha</h1>
        <p className="mt-2 text-sm text-muted">Informe seu email e enviaremos um link para redefinir sua senha.</p>
      </div>
      <RecoveryForm />
    </div>
  );
}
