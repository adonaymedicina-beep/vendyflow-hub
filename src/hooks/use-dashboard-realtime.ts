import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

const DASHBOARD_QUERY_KEYS = [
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
  "lancamentos_financeiros",
  "crediario_parcelas",
  "parcelas_crediario",
  "metas_loja",
  "nps_respostas",
  "csat_respostas",
  "cupons",
] as const;

export function invalidateDashboardQueries(queryClient: ReturnType<typeof useQueryClient>) {
  DASHBOARD_QUERY_KEYS.forEach((key) => {
    queryClient.invalidateQueries({ queryKey: [key] });
  });
}

export function useDashboardRealtime(tenantId?: string | null) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!tenantId) return;

    const refreshDashboard = () => invalidateDashboardQueries(queryClient);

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
      supabase.removeChannel(channel);
    };
  }, [queryClient, tenantId]);
}
