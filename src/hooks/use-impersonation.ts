/**
 * VENDY360-DOC — Hook — use-impersonation
 * Lê estado da impersonação ativa do platform admin.
 */
import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { callAdminApi } from "@/lib/admin-api";

export type ImpersonationState = {
  active: boolean;
  tenantId: string | null;
  tenantName: string | null;
  loading: boolean;
};

export function useImpersonation() {
  const [state, setState] = useState<ImpersonationState>({
    active: false,
    tenantId: null,
    tenantName: null,
    loading: true,
  });

  const refresh = useCallback(async () => {
    const { data: tenantId } = await supabase.rpc("active_impersonation_tenant");
    if (!tenantId) {
      setState({ active: false, tenantId: null, tenantName: null, loading: false });
      return;
    }
    const { data: t } = await supabase
      .from("tenants")
      .select("store_name")
      .eq("id", tenantId)
      .maybeSingle();
    setState({
      active: true,
      tenantId,
      tenantName: t?.store_name ?? null,
      loading: false,
    });
  }, []);

  useEffect(() => {
    refresh();
    // Poll a cada 30s para detectar expiração
    const id = setInterval(refresh, 30_000);
    return () => clearInterval(id);
  }, [refresh]);

  const end = useCallback(
    async (reason = "manual") => {
      await callAdminApi("end-impersonation", { reason });
      await refresh();
    },
    [refresh],
  );

  return { ...state, refresh, end };
}
