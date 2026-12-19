/**
 * VENDY360-DOC — Hook useTenant
 * Arquivo: src/hooks/use-tenant.ts
 *
 * Retorna tenant_id e dados do tenant do usuário autenticado.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";

export function useTenant() {
  const { user } = useAuth();

  const { data: tenant, isLoading } = useQuery({
    queryKey: ["tenant", user?.id],
    queryFn: async () => {
      if (!user) return null;

      // Get tenant from tenant_members
      const { data: members, error: memberError } = await supabase
        .from("tenant_members")
        .select(
          `
          tenant_id,
          tenants (
            id,
            store_name,
            slug,
            plan,
            features,
            settings
          )
        `,
        )
        .eq("user_id", user.id)
        .eq("ativo", true)
        .order("created_at", { ascending: true })
        .limit(1);

      if (memberError) throw memberError;

      if (members && members.length > 0) {
        return members[0].tenants;
      }

      return null;
    },
    enabled: !!user,
    staleTime: 30 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const checkFeature = (feature: string) => {
    if (!tenant?.features) return false;
    const features = tenant.features as Record<string, any>;
    return !!features[feature];
  };

  return {
    tenantId: tenant?.id,
    tenant,
    checkFeature,
    isLoading,
  };
}
