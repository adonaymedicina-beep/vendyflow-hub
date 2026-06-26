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
        .select(`
          tenant_id,
          tenants (
            id,
            store_name,
            slug,
            plan,
            features
          )
        `)
        .eq("user_id", user.id)
        .order("created_at", { ascending: true })
        .limit(1);

      if (memberError) throw memberError;

      if (members && members.length > 0) {
        return members[0].tenants;
      }

      // If no tenant, create a default one
      const { data: newTenant, error: createError } = await supabase
        .from("tenants")
        .insert({ 
          store_name: "Minha Loja",
          slug: `minha-loja-${Math.random().toString(36).substring(2, 7)}`,
          plan: 'trial',
          status: 'trial',
          features: { multi_loja: false }
        })
        .select()
        .single();

      if (createError) throw createError;

      await supabase.from("tenant_members").insert({
        tenant_id: newTenant.id,
        user_id: user.id,
        role: "owner"
      });

      await supabase.from("lojas").insert({
        tenant_id: newTenant.id,
        nome: "Loja Principal",
        slug: "loja-principal",
        ativa: true,
        is_principal: true
      });

      return newTenant;
    },
    enabled: !!user,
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
    isLoading 
  };
}

