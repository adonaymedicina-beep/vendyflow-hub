import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { ContadorLayout } from "@/components/contador/ContadorLayout";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/portal-contador/$tenantSlug")({
  beforeLoad: async ({ params }) => {
    const { data: { session } } = await supabase.auth.getSession();
    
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

    const { data: tenantData } = await supabase.from("tenants").select("id").eq("slug", params.tenantSlug).single();
    
    if (tenantData) {
      await supabase.from("portal_contador_acessos").insert({
        tenant_id: tenantData.id,
        user_id: session.user.id,
        user_agent: typeof navigator !== 'undefined' ? navigator.userAgent : 'server'
      });
    }
  },
  component: ContadorLayout,
});
