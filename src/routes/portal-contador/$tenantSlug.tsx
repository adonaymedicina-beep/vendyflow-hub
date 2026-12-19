/**
 * VENDY360-DOC — Portal Contador — Layout
 * Arquivo: src/routes/portal-contador/$tenantSlug.tsx
 *
 * Guard do portal externo do contador. Resolve o tenant pelo slug da URL e
 * autoriza se: (a) existe vínculo ativo em portal_contador_acessos para o
 * usuário e aquele tenant, OU (b) o usuário é admin do próprio tenant.
 */

import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { ContadorLayout } from "@/components/contador/ContadorLayout";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/portal-contador/$tenantSlug")({
  beforeLoad: async ({ params }) => {
    const sessionResult = await supabase.auth.getSession();
    const session = sessionResult?.data?.session ?? null;
    if (!session) {
      throw redirect({ to: "/login" });
    }

    const { data: tenant, error: tenantErr } = await supabase
      .from("tenants")
      .select("id")
      .eq("slug", params.tenantSlug)
      .maybeSingle();

    if (tenantErr || !tenant) {
      throw redirect({ to: "/app" });
    }

    const uid = session.user.id;

    // (a) vínculo ativo de contador para este tenant
    const { data: acesso } = await supabase
      .from("portal_contador_acessos")
      .select("id")
      .eq("user_id", uid)
      .eq("tenant_id", tenant.id)
      .eq("ativo", true)
      .maybeSingle();

    if (acesso) return;

    // (b) admin do próprio tenant acessando o próprio slug
    const { data: member } = await supabase
      .from("tenant_members")
      .select("role")
      .eq("user_id", uid)
      .eq("tenant_id", tenant.id)
      .eq("role", "admin")
      .maybeSingle();

    if (member) return;

    throw redirect({ to: "/app" });
  },
  component: ContadorLayout,
});
