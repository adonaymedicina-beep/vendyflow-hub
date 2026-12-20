/**
 * VENDY360-DOC — Painel Visão Geral de Recebimentos
 * KPIs consolidados de Crediário + Contas a Receber.
 */

import { StatStrip, V2Card, Pill, GridTable } from "@/components/layout/v2";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { useTenant } from "@/hooks/use-tenant";

const brl = (n: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(n || 0);

export function VisaoGeralPanel({
  onGoToTab,
}: {
  onGoToTab?: (tab: "crediario" | "todos") => void;
}) {
  const { tenantId } = useTenant();

  // Entradas do mês: pagamentos das vendas, agrupados por dia e forma
  const { data: entradas } = useQuery({
    queryKey: ["recebimentos-entradas-mes", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const ini = new Date();
      ini.setDate(1);
      ini.setHours(0, 0, 0, 0);
      const { data, error } = await supabase
        .from("pagamentos_venda")
        .select("forma_pagamento,valor,taxa_valor,parcelas,created_at,status")
        .eq("tenant_id", tenantId!)
        .gte("created_at", ini.toISOString())
        .limit(2000);
      if (error) throw error;
      return (data ?? []).filter((p: any) => (p.status ?? "pago") !== "cancelado");
    },
  });

  const { data, isLoading } = useQuery({
    queryKey: ["recebimentos-visao-geral", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const [{ data: parcelas }, { data: lancamentos }] = await Promise.all([
        supabase
          .from("crediario_parcelas")
          .select("valor,status,data_vencimento")
          .eq("tenant_id", tenantId!),
        supabase
          .from("lancamentos_financeiros")
          .select("valor,status,data_vencimento")
          .eq("tenant_id", tenantId!)
          .eq("tipo", "receita")
          .not("data_vencimento", "is", null),
      ]);

      const hoje = new Date();
      const crediario = (parcelas ?? []).reduce(
        (acc: any, p: any) => {
          const v = Number(p.valor) || 0;
          if (p.status === "pago") acc.recebido += v;
          else if (p.status === "cancelado") {
            /* skip */
          } else if (
            p.status === "vencido" ||
            (p.data_vencimento && new Date(p.data_vencimento) < hoje)
          )
            acc.vencido += v;
          else acc.aReceber += v;
          return acc;
        },
        { aReceber: 0, recebido: 0, vencido: 0 },
      );

      const todos = (lancamentos ?? []).reduce(
        (acc: any, c: any) => {
          const v = (Number(c.valor) || 0) / 100;
          if (c.status === "pago") acc.recebido += v;
          else if (c.data_vencimento && new Date(c.data_vencimento) < hoje) acc.vencido += v;
          else acc.aReceber += v;
          return acc;
        },
        { aReceber: 0, recebido: 0, vencido: 0 },
      );

      const totalAReceber = crediario.aReceber + todos.aReceber;
      const totalRecebido = crediario.recebido + todos.recebido;
      const totalVencido = crediario.vencido + todos.vencido;
      const base = totalAReceber + totalVencido + totalRecebido;
      const inadimplencia = base > 0 ? (totalVencido / base) * 100 : 0;

      return { crediario, todos, totalAReceber, totalRecebido, totalVencido, inadimplencia };
    },
  });

  const forma = (p: string) => {
    const f = (p || "").toLowerCase();
    if (f.startsWith("crediar"))
      return { label: "Crediário", tone: "gray" as const, chega: "Nas parcelas" };
    if (f.startsWith("cred"))
      return { label: "Cartão", tone: "violet" as const, chega: "Em 30 dias" };
    if (f.startsWith("deb")) return { label: "Cartão", tone: "violet" as const, chega: "Em 1 dia" };
    if (f === "pix") return { label: "PIX", tone: "blue" as const, chega: "Hoje" };
    return { label: "Dinheiro", tone: "gray" as const, chega: "Hoje" };
  };

  const linhas = (() => {
    const m = new Map<string, any>();
    for (const p of (entradas ?? []) as any[]) {
      const d = new Date(p.created_at);
      const fm = forma(p.forma_pagamento);
      const k = `${d.toISOString().slice(0, 10)}|${fm.label}|${fm.chega}`;
      const cur = m.get(k) ?? { key: k, ts: d.getTime(), fm, valor: 0, dia: d };
      cur.valor += Number(p.valor) || 0;
      m.set(k, cur);
    }
    return [...m.values()].sort((a, b) => b.ts - a.ts).slice(0, 10);
  })();

  const cartao = ((entradas ?? []) as any[]).filter((p) => {
    const f = (p.forma_pagamento || "").toLowerCase();
    return (f.startsWith("cred") && !f.startsWith("crediar")) || f.startsWith("deb");
  });
  const vendasCartao = cartao.reduce((a, p) => a + (Number(p.valor) || 0), 0) / 100;
  const taxas = cartao.reduce((a, p) => a + (Number(p.taxa_valor) || 0), 0) / 100;
  const mes = new Date().toLocaleDateString("pt-BR", { month: "long" });

  return (
    <div className="space-y-5">
      <StatStrip
        items={[
          ["A receber", isLoading ? "…" : brl(data?.totalAReceber ?? 0), "crediário e outros"],
          ["Recebido", isLoading ? "…" : brl(data?.totalRecebido ?? 0)],
          ["Vencido", isLoading ? "…" : brl(data?.totalVencido ?? 0)],
          ["Inadimplência", isLoading ? "…" : `${(data?.inadimplencia ?? 0).toFixed(1)}%`],
        ]}
      />
      <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-4 items-start">
        <V2Card title="Entradas do mês" right={mes}>
          <GridTable
            cols={[
              ["Dia", "70px"],
              ["Origem", "1fr"],
              ["Forma", "100px"],
              ["Valor", "110px"],
              ["Chega em", "100px"],
            ]}
            empty="Nenhuma venda este mês ainda."
            rows={linhas.map((l) => ({
              key: l.key,
              cells: [
                l.dia.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }),
                "Vendas do dia",
                <Pill key="f" tone={l.fm.tone}>
                  {l.fm.label}
                </Pill>,
                brl(l.valor / 100),
                l.fm.chega,
              ],
            }))}
          />
        </V2Card>

        <div className="space-y-4">
          <V2Card title="Taxas e prazos">
            <dl className="text-sm">
              {[
                ["Vendas no cartão", brl(vendasCartao)],
                ["Taxas descontadas", brl(taxas)],
                ["Líquido a receber", brl(vendasCartao - taxas)],
              ].map(([k, v]) => (
                <div
                  key={k}
                  className="flex justify-between py-2 border-b border-[#EAECF0] last:border-0"
                >
                  <dt className="text-[#667085]">{k}</dt>
                  <dd className="font-semibold tabular-nums">{v}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 rounded-lg bg-[#EEF3FF] text-[#1A44B4] text-[13px] p-3">
              O cartão no crédito só chega na parcela. O painel já mostra isso como “a receber”.
            </p>
          </V2Card>

          <V2Card title="Contas a receber">
            {[
              ["Crediário (carnê)", "crediario", data?.crediario],
              ["Outros recebíveis", "todos", data?.todos],
            ].map(([nome, tab, v]: any) => (
              <button
                key={tab}
                type="button"
                onClick={() => onGoToTab?.(tab)}
                className="w-full flex items-center justify-between py-2.5 border-b border-[#EAECF0] last:border-0 text-left text-sm hover:bg-[#F9FAFB]"
              >
                <span className="font-semibold">{nome}</span>
                <span className="text-[#475467] tabular-nums">
                  {brl(v?.aReceber ?? 0)} a receber
                  {(v?.vencido ?? 0) > 0 && (
                    <span className="text-red-700"> · {brl(v.vencido)} vencido</span>
                  )}
                </span>
              </button>
            ))}
          </V2Card>
        </div>
      </div>
    </div>
  );
}
