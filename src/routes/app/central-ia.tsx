/**
 * VENDY360-DOC — Central de IA
 * Arquivo: src/routes/app/central-ia.tsx
 */

import { createFileRoute, Link } from "@tanstack/react-router";
import { IconTrendingUp, IconAlertCircle, IconBox, IconSparkles, IconTarget, IconArrowRight, IconBolt, IconChartBar, BrainCircuit, IconInfoCircle, IconChevronRight } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { PlanGate } from "@/components/PlanGate";
import { startOfMonth, endOfMonth, subMonths, format } from "date-fns";
import { ptBR } from "date-fns/locale";

export const Route = createFileRoute("/app/central-ia")({
  component: () => (
    <PlanGate feature="central_ia" featureName="Central de IA">
      <CentralIA />
    </PlanGate>
  ),
});

const brl = (v: number) =>
  (v / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

function CentralIA() {
  const { tenantId } = useTenant();
  const now = new Date();
  const inicioMes = startOfMonth(now).toISOString();
  const fimMes = endOfMonth(now).toISOString();
  const inicioMesAnt = startOfMonth(subMonths(now, 1)).toISOString();
  const fimMesAnt = endOfMonth(subMonths(now, 1)).toISOString();

  const { data: vendasMes, isLoading: lVendas } = useQuery({
    queryKey: ["cia-vendas-mes", tenantId, inicioMes],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data } = await supabase
        .from("vendas")
        .select("total, created_at, cliente_id")
        .eq("tenant_id", tenantId!)
        .eq("status", "finalizada")
        .gte("created_at", inicioMes)
        .lte("created_at", fimMes);
      return data ?? [];
    },
  });

  const { data: vendasMesAnt } = useQuery({
    queryKey: ["cia-vendas-mes-ant", tenantId, inicioMesAnt],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data } = await supabase
        .from("vendas")
        .select("total")
        .eq("tenant_id", tenantId!)
        .eq("status", "finalizada")
        .gte("created_at", inicioMesAnt)
        .lte("created_at", fimMesAnt);
      return data ?? [];
    },
  });

  const { data: clientesRisco } = useQuery({
    queryKey: ["cia-clientes-risco", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data } = await supabase
        .from("clientes")
        .select("id, nome, segmento, ultima_compra")
        .eq("tenant_id", tenantId!)
        .in("segmento", ["em_risco", "inativo"]);
      return data ?? [];
    },
  });

  const { data: estoqueRuptura } = useQuery({
    queryKey: ["cia-ruptura", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data } = await supabase
        .from("produto_variantes")
        .select("id, estoque, produtos(nome, tenant_id)")
        .lte("estoque", 3)
        .gt("estoque", 0);
      return (data ?? []).filter((v: any) => v.produtos?.tenant_id === tenantId);
    },
  });

  const { data: upsellItems } = useQuery({
    queryKey: ["cia-upsell", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data } = await supabase
        .from("upsell_config")
        .select("id, ancora:produtos!upsell_config_produto_ancora_id_fkey(nome), sugerido:produtos!upsell_config_produto_sugerido_id_fkey(nome), conversao_percent")
        .eq("tenant_id", tenantId!)
        .eq("ativo", true)
        .order("conversao_percent", { ascending: false })
        .limit(3);
      return data ?? [];
    },
  });

  const receitaMes = (vendasMes ?? []).reduce((s: number, v: any) => s + (v.total ?? 0), 0);
  const receitaAnt = (vendasMesAnt ?? []).reduce((s: number, v: any) => s + (v.total ?? 0), 0);
  const variacaoReceita = receitaAnt > 0 ? Math.round(((receitaMes - receitaAnt) / receitaAnt) * 100) : 0;
  const totalVendas = (vendasMes ?? []).length;
  const ticketMedio = totalVendas > 0 ? Math.round(receitaMes / totalVendas) : 0;
  const clientesEmRisco = (clientesRisco ?? []).length;
  const produtosRuptura = (estoqueRuptura ?? []).length;

  const isLoading = lVendas;

  const insights = [
    {
      t: "Faturamento do Mês",
      d: `${brl(receitaMes)} em ${totalVendas} vendas. Ticket médio: ${brl(ticketMedio)}. ${variacaoReceita >= 0 ? `Alta de ${variacaoReceita}%` : `Queda de ${Math.abs(variacaoReceita)}%`} vs mês anterior.`,
      cat: "Vendas",
      status: variacaoReceita >= 0 ? "oportunidade" : "alerta",
      icon: <IconTrendingUp className="text-emerald-500" size={20} />,
      link: "/app/vendas",
    },
    {
      t: "Clientes em Risco",
      d: clientesEmRisco > 0
        ? `${clientesEmRisco} cliente${clientesEmRisco > 1 ? "s" : ""} no segmento em risco ou inativo. Considere disparar uma campanha de reativação.`
        : "Nenhum cliente em risco no momento. Base de clientes saudável.",
      cat: "Retenção",
      status: clientesEmRisco > 5 ? "crítico" : clientesEmRisco > 0 ? "alerta" : "oportunidade",
      icon: <IconAlertCircle className="text-amber-500" size={20} />,
      link: "/app/crm/funil",
    },
    {
      t: "Estoque Crítico",
      d: produtosRuptura > 0
        ? `${produtosRuptura} variante${produtosRuptura > 1 ? "s" : ""} com 3 unidades ou menos. Verifique o estoque inteligente para sugestões de reposição.`
        : "Nenhum produto em nível crítico de estoque.",
      cat: "Estoque",
      status: produtosRuptura > 3 ? "crítico" : produtosRuptura > 0 ? "alerta" : "oportunidade",
      icon: <IconBox className="text-red-500" size={20} />,
      link: "/app/estoque-inteligente",
    },
    {
      t: "Upsell Ativo",
      d: (upsellItems ?? []).length > 0
        ? `${(upsellItems ?? []).length} regra${(upsellItems ?? []).length > 1 ? "s" : ""} de compre junto ativa${(upsellItems ?? []).length > 1 ? "s" : ""}. Configure mais combinações para aumentar o ticket médio.`
        : "Nenhuma regra de upsell configurada. Acesse Produtos → Compre Junto para criar sugestões automáticas.",
      cat: "Marketing",
      status: (upsellItems ?? []).length > 0 ? "oportunidade" : "alerta",
      icon: <IconSparkles className="text-purple-500" size={20} />,
      link: "/app/upsell",
    },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-purple-100 rounded-2xl flex items-center justify-center text-purple-600">
            <BrainCircuit className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-slate-900">Central IA</h1>
            <p className="text-slate-500 font-semibold text-sm">
              Insights baseados nos dados reais da sua loja · {format(now, "MMMM yyyy", { locale: ptBR })}
            </p>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-white rounded-[32px] h-40 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {insights.map((insight, i) => (
                <Card key={i} className="border-none shadow-sm bg-white hover:shadow-md transition-all rounded-[32px] overflow-hidden">
                  <CardHeader className="pb-4">
                    <div className="flex items-center justify-between mb-2">
                      <Badge className={cn(
                        "font-semibold text-xs uppercase tracking-widest px-2 py-0.5 border-none",
                        insight.status === "oportunidade" ? "bg-emerald-100 text-emerald-600" :
                        insight.status === "alerta" ? "bg-amber-100 text-amber-600" :
                        "bg-red-100 text-red-600"
                      )}>
                        {insight.status}
                      </Badge>
                      <span className="text-xs font-semibold text-slate-300 uppercase">{insight.cat}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center">
                        {insight.icon}
                      </div>
                      <CardTitle className="text-base font-semibold text-slate-900">{insight.t}</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm font-semibold text-slate-500 leading-relaxed mb-6">
                      {insight.d}
                    </p>
                    <IconLink to={insight.link}>
                      <Button variant="ghost" className="w-full justify-between h-10 rounded-xl text-xs font-semibold uppercase text-purple-600 hover:bg-purple-50 px-4">
                        Ver detalhes <IconArrowRight size={16} />
                      </Button>
                    </IconLink>
                  </CardContent>
                </Card>
              ))}
            </div>

            <Card className="border-none shadow-sm bg-white rounded-[32px] p-8">
              <h3 className="text-lg font-semibold mb-8 flex items-center gap-2">
                <IconTarget className="text-blue-600" size={20} /> Métricas do Mês
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">Faturamento</p>
                  <div className="text-3xl font-semibold text-slate-900">{brl(receitaMes)}</div>
                  <p className={cn("text-xs font-semibold uppercase tracking-widest",
                    variacaoReceita >= 0 ? "text-emerald-500" : "text-red-500"
                  )}>
                    {variacaoReceita >= 0 ? "+" : ""}{variacaoReceita}% vs mês anterior
                  </p>
                </div>
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">Clientes em Risco</p>
                  <div className="text-3xl font-semibold text-slate-900">{clientesEmRisco}</div>
                  <p className={cn("text-xs font-semibold uppercase tracking-widest",
                    clientesEmRisco === 0 ? "text-emerald-500" : "text-amber-500"
                  )}>
                    {clientesEmRisco === 0 ? "Base saudável" : "Precisam de atenção"}
                  </p>
                </div>
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">Estoque Crítico</p>
                  <div className="text-3xl font-semibold text-slate-900">{produtosRuptura}</div>
                  <p className={cn("text-xs font-semibold uppercase tracking-widest",
                    produtosRuptura === 0 ? "text-emerald-500" : "text-red-500"
                  )}>
                    {produtosRuptura === 0 ? "Estoque ok" : "variante(s) crítica(s)"}
                  </p>
                </div>
              </div>
            </Card>
          </div>

          <div className="space-y-8">
            <Card className="border-none shadow-sm bg-[#0D1B3E] text-white rounded-[32px] p-6 overflow-hidden relative">
              <div className="absolute top-0 right-0 p-4 opacity-10">
                <IconBolt size={96} />
              </div>
              <h3 className="text-lg font-semibold mb-6 relative z-10 flex items-center gap-2">
                <IconSparkles className="text-blue-400" size={20} /> Resumo do Mês
              </h3>
              <div className="space-y-4 relative z-10">
                <p className="text-xs font-semibold text-blue-100 leading-relaxed">
                  {receitaMes > 0
                    ? `Sua loja faturou ${brl(receitaMes)} em ${totalVendas} vendas este mês. ${variacaoReceita >= 0 ? `Crescimento de ${variacaoReceita}% em relação ao mês anterior.` : `Queda de ${Math.abs(variacaoReceita)}% em relação ao mês anterior. Avalie ações de reativação.`}`
                    : "Nenhuma venda registrada neste mês ainda. Inicie uma venda no PDV."}
                </p>
                <Separator className="bg-white/10" />
                <div className="flex items-center gap-3 p-3 bg-white/5 rounded-2xl border border-white/10">
                  <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                    <IconChartBar size={16} />
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase text-white/50">Ticket Médio</p>
                    <p className="text-xs font-semibold">{brl(ticketMedio)} por venda</p>
                  </div>
                </div>
              </div>
            </Card>

            <Card className="border-none shadow-sm bg-white rounded-[32px] p-6">
              <h3 className="text-lg font-semibold mb-6">Upsell Ativo</h3>
              {(upsellItems ?? []).length === 0 ? (
                <p className="text-sm text-slate-400 font-semibold">Nenhuma regra configurada.</p>
              ) : (
                <div className="space-y-4">
                  {(upsellItems ?? []).map((up: any, i: number) => (
                    <div key={i} className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{up.sugerido?.nome ?? "Produto"}</p>
                        <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest">
                          Com: {up.ancora?.nome ?? "—"}
                        </p>
                      </div>
                      {up.conversao_percent != null && (
                        <div className="text-right">
                          <span className="text-xs font-semibold uppercase text-slate-300 block">Conversão</span>
                          <span className="text-xs font-semibold text-blue-600">{up.conversao_percent}%</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card className="border-none shadow-sm bg-emerald-50 rounded-[32px] p-6 border border-emerald-100">
              <div className="flex items-center gap-3 text-emerald-600 mb-4">
                <IconInfoCircle size={24} />
                <h3 className="font-semibold text-sm uppercase tracking-widest">Dica</h3>
              </div>
              <p className="text-xs font-semibold text-emerald-700 leading-relaxed">
                Use o Assistente Lu para consultar dados em linguagem natural: "quanto vendi hoje?", "quais clientes estão inativos?".
              </p>
              <IconLink to="/app/assistente">
                <Button variant="link" className="text-emerald-600 font-semibold text-xs uppercase tracking-widest p-0 mt-4 h-auto">
                  Abrir Assistente <IconChevronRight className="inline" size={16} />
                </Button>
              </IconLink>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
