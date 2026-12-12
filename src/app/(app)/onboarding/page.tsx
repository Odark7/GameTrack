import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/auth";
import { OnboardingForm } from "./onboarding-form";

export const metadata: Metadata = { title: "Configurar perfil" };

export default async function OnboardingPage() {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");
  if (profile.profile_completed) redirect("/home");
  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-8">
        <p className="text-sm text-primary font-medium mb-2">Primeiro acesso</p>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Configure seu perfil</h1>
        <p className="mt-2 text-muted">Isso ajuda outros jogadores a te encontrarem e deixa seu perfil com a sua cara.</p>
      </div>
      <OnboardingForm profile={profile} />
    </div>
  );
}
