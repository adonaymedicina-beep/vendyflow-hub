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
        .select("tenant_id")
        .eq("user_id", user.id)
        .order("created_at", { ascending: true })
        .limit(1);

      if (memberError) throw memberError;

      if (members && members.length > 0) {
        return members[0].tenant_id;
      }

      // If no tenant, create a default one (for demo/onboarding purposes)
      const { data: newTenant, error: createError } = await supabase
        .from("tenants")
        .insert({ 
          store_name: "Minha Loja",
          slug: `minha-loja-${Math.random().toString(36).substring(2, 7)}`,
          plan: 'trial',
          status: 'trial'
        })
        .select()
        .single();

      if (createError) throw createError;

      const { error: linkError } = await supabase
        .from("tenant_members")
        .insert({
          tenant_id: newTenant.id,
          user_id: user.id,
          role: "owner"
        });

      if (linkError) throw linkError;

      // Create a default store
      const { error: storeError } = await supabase
        .from("lojas")
        .insert({
          tenant_id: newTenant.id,
          nome: "Loja Principal",
          slug: "loja-principal",
          ativa: true,
          is_principal: true
        });

      if (storeError) throw storeError;

      return newTenant.id;
    },
    enabled: !!user,
  });

  return { tenantId: tenant, isLoading };
}
