/**
 * VENDY360-DOC — Portal Contador — Layout
 * Arquivo: src/routes/portal-contador/$tenantSlug.tsx
 *
 * Layout do portal externo do contador (token por slug do tenant).
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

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
