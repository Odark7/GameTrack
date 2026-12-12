import type { Metadata } from "next";
import { SignupForm } from "./signup-form";

export const metadata: Metadata = { title: "Criar conta" };

export default function SignupPage() {
  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight">Crie sua conta</h1>
        <p className="mt-2 text-sm text-muted">Monte seu perfil gamer e comece a acompanhar sua jornada.</p>
      </div>
      <SignupForm />
    </div>
  );
}
