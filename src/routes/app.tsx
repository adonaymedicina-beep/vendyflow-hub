import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { AppSidebar } from "@/components/layout/AppSidebar";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/app")({
  beforeLoad: async ({ location }) => {
    // Skip auth checks during SSR — browser APIs aren't available
    if (typeof window === "undefined") return;

    const sessionResult = await supabase.auth.getSession();
    const session = sessionResult?.data?.session ?? null;

    if (!session) {
      throw redirect({
        to: "/",
        search: {
          redirect: location.href,
        },
      });
    }

    // MFA check
    const { data: member } = await supabase
      .from("tenant_members")
      .select("tenant_id, role")
      .eq("user_id", session.user.id)
      .maybeSingle();

    if (member?.role === 'admin' || member?.role === 'owner') {
      const { data: mfa } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (mfa && mfa.nextLevel === 'aal2' && mfa.currentLevel !== 'aal2') {
        console.warn("MFA (AAL2) is mandatory for admin roles.");
      }
    }

    // O app permanece acessível; o dashboard mostra um aviso se o onboarding ainda estiver incompleto.
  },
  component: AppLayout,
});

function AppLayout() {
  return (
    <div className="flex h-screen bg-slate-50 dark:bg-[#020617] overflow-hidden">
      <AppSidebar />
      <main className="flex-1 overflow-y-auto">
        <div className="p-8 max-w-[1600px] mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
