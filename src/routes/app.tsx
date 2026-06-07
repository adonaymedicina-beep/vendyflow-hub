import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { AppSidebar } from "@/components/layout/AppSidebar";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/app")({
  beforeLoad: async ({ location }) => {
    // Skip auth checks during SSR — browser APIs aren't available
    if (typeof window === "undefined") return;

    const { data: { session } } = await supabase.auth.getSession();

    if (!session) {
      const onboardingCompleted = localStorage.getItem("onboarding_completed") === "true";
      if (!onboardingCompleted) {
        throw redirect({
          to: "/",
          search: {
            redirect: location.href,
          },
        });
      }
    }

    if (session) {
      // MFA (AAL2) requirement check for sensitive roles
      const { data: member } = await supabase
        .from("tenant_members")
        .select("role")
        .eq("user_id", session.user.id)
        .maybeSingle();

      if (member?.role === 'admin' || member?.role === 'owner') {
        const { data: mfa } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
        if (mfa.nextLevel === 'aal2' && mfa.currentLevel !== 'aal2') {
          // In a real app, redirect to /mfa-verify. For now, we log and allow with warning or toast
          console.warn("MFA (AAL2) is mandatory for admin roles.");
        }
      }
    }

    const onboardingCompleted = localStorage.getItem("onboarding_completed") === "true";
    if (!onboardingCompleted && location.pathname !== "/onboarding") {
      throw redirect({
        to: "/onboarding",
      });
    }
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
