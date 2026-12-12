import { redirect } from "next/navigation";
import { Sidebar } from "@/components/layout/sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { MobileNav } from "@/components/layout/mobile-nav";
import { getCurrentProfile, getCurrentUser } from "@/lib/auth";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const profile = await getCurrentProfile();

  // Se o perfil existe mas não foi concluído, força onboarding (exceto a própria página)
  // A verificação fina é feita no middleware/página de onboarding; aqui só passamos o perfil.
  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="flex min-h-screen">
        <div className="hidden lg:block sticky top-0 h-screen">
          <Sidebar />
        </div>
        <div className="flex-1 min-w-0 flex flex-col">
          <AppHeader profile={profile} />
          <main className="flex-1 px-4 sm:px-6 py-6 pb-24 lg:pb-8">
            <div className="mx-auto w-full max-w-[1200px]">
              {children}
            </div>
          </main>
        </div>
      </div>
      <MobileNav />
    </div>
  );
}
