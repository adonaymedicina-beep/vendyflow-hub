import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { AppSidebar } from "@/components/layout/AppSidebar";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/app")({
  beforeLoad: async ({ location }) => {
    // Skip auth checks during SSR — browser APIs aren't available
    if (typeof window === "undefined") return;

    const { data: { session } } = await supabase.auth.getSession();

    // For preview/demo purposes, we'll also check localStorage if no session exists
    // to allow testing the flow without full auth setup if needed.
    const onboardingCompleted = localStorage.getItem("onboarding_completed") === "true";

    if (!session && !onboardingCompleted) {
      throw redirect({
        to: "/",
        search: {
          redirect: location.href,
        },
      });
    }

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
