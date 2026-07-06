import { useEffect, useRef } from "react";
import { type QueryClient, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const DASHBOARD_QUERY_KEYS = [
  "kpi-card",
  "sales-chart",
  "goal-progress",
  "dashboard-insights-widget",
  "dashboard-acoes",
  "dashboard-clientes-inativos",
  "vendas",
  "historico-vendas",
  "clientes",
  "crm-funil-clientes",
  "estoque",
  "estoque-classificacao",
  "financeiro",
  "fin-receita",
  "fin-despesas",
  "fin-ticket",
  "caixa",
  "metas",
  "comissoes",
  "fidelidade",
  "cupons",
] as const;

const TABLES_WITH_TENANT = [
  "vendas",
  "itens_venda",
  "pagamentos_venda",
  "caixa_movimentacoes",
  "caixa_sessoes",
  "clientes",
  "produto_variantes",
  "movimentacoes_estoque",
  "lancamentos_financeiros",
  "crediario_parcelas",
  "parcelas_crediario",
  "metas_loja",
  "nps_respostas",
  "csat_respostas",
  "cupons",
  "comissoes",
  "fidelidade_movimentos",
  "credito_movimentos",
] as const;

export function invalidateDashboardQueries(queryClient: QueryClient) {
  queryClient.invalidateQueries({
    predicate: (query) => DASHBOARD_QUERY_KEYS.includes(query.queryKey[0] as any),
  });

  queryClient.refetchQueries({
    type: "active",
    predicate: (query) => DASHBOARD_QUERY_KEYS.includes(query.queryKey[0] as any),
  });
}

export function useDashboardRealtime(tenantId?: string | null) {
  const queryClient = useQueryClient();
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!tenantId) return;

    // Debounce coalesces bursts (ex: finalização de venda dispara N eventos)
    const refreshDashboard = () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        invalidateDashboardQueries(queryClient);
      }, 300);
    };

    const channel = supabase.channel(`dashboard-live-${tenantId}`);

    TABLES_WITH_TENANT.forEach((table) => {
      channel.on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table,
          filter: `tenant_id=eq.${tenantId}`,
        },
        refreshDashboard,
      );
    });

    channel.subscribe();

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      supabase.removeChannel(channel);
    };
  }, [queryClient, tenantId]);
}
