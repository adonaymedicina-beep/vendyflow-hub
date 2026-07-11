/**
 * VENDY360-DOC — Hook useMyRole
 * Arquivo: src/hooks/use-role.ts
 *
 * Retorna o papel do usuário no tenant ativo. Cacheado 30min.
 */

import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import type { Role } from "@/lib/permissions";

export function useMyRole() {
  const { user } = useAuth();

  const { data: role, isLoading } = useQuery({
    queryKey: ["my-role", user?.id],
    queryFn: async (): Promise<Role | null> => {
      if (!user) return null;
      const { data } = await supabase
        .from("tenant_members")
        .select("role")
        .eq("user_id", user.id)
        .eq("ativo", true)
        .order("created_at", { ascending: true })
        .limit(1)
        .maybeSingle();
      return (data?.role as Role | undefined) ?? null;
    },
    enabled: !!user,
    staleTime: 30 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  return { role: role ?? null, isLoading };
}
