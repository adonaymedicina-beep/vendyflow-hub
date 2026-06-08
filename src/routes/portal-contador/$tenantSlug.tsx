import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { ContadorLayout } from "@/components/contador/ContadorLayout";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/portal-contador/$tenantSlug")({
  beforeLoad: async ({ params }) => {
    const sessionResult = await supabase.auth.getSession();
    const session = sessionResult?.data?.session ?? null;
    
    if (!session) {
      throw redirect({
        to: "/",
      });
    }

    const { data: member, error } = await supabase
      .from("tenant_members")
      .select("role, tenant_id")
      .eq("user_id", session.user.id)
      .single();

    if (error || !member || (member.role !== "contador" && member.role !== "owner" && member.role !== "admin")) {
       throw redirect({ to: "/app" });
    }

    // Optional: Log access here using contador_access_logs if needed
  },
  component: ContadorLayout,
});
