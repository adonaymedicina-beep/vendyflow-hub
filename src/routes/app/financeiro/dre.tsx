/**
 * VENDY360-DOC — DRE
 * Arquivo: src/routes/app/financeiro/dre.tsx
 *
 * Demonstração de Resultados do Exercício.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Supabase).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute } from "@tanstack/react-router";
import { TrendingUp, TrendingDown, DollarSign, Calendar, ChevronDown } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { format, startOfMonth, endOfMonth, subMonths, addMonths } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { PageHeader, V2Card } from "@/components/layout/v2";
import { Button } from "@/components/ui/button";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { useMultiLojaStore } from "@/hooks/use-multi-loja";
import { useTenant } from "@/hooks/use-tenant";

export const Route = createFileRoute("/app/financeiro/dre")({
  component: DREView,
});

function DREView() {
  const { tenantId } = useTenant();
  const [dateRange, setDateRange] = useState<{ from: Date; to: Date }>({
    from: startOfMonth(new Date()),
    to: endOfMonth(new Date()),
  });
  const { selectedLojaId } = useMultiLojaStore();

  // Fetch data
  const { data: vendas, isLoading: loadingVendas } = useQuery({
    queryKey: ["vendas-dre", dateRange.from, dateRange.to, selectedLojaId],
    enabled: !!tenantId,
    queryFn: async () => {
      let query = supabase
        .from("vendas")
        .select("*")
        .eq("tenant_id", tenantId!)
        .eq("status", "finalizada")
        .neq("status", "cancelada")
        .gte("created_at", dateRange.from.toISOString())
        .lte("created_at", dateRange.to.toISOString());

      if (selectedLojaId) {
        query = query.eq("loja_id", selectedLojaId);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });

  const { data: itensVenda, isLoading: loadingItens } = useQuery({
    queryKey: ["itens-venda-dre", dateRange.from, dateRange.to, selectedLojaId],
    enabled: !!tenantId,
    queryFn: async () => {
      let query = supabase
        .from("itens_venda")
        .select(
          "*, custo_unitario, produto:produtos(preco_custo), venda:vendas!inner(loja_id,tenant_id,status)",
        )
        .eq("tenant_id", tenantId!)
        .eq("venda.tenant_id", tenantId!)
        .eq("venda.status", "finalizada")
        .neq("venda.status", "cancelada")
        .gte("created_at", dateRange.from.toISOString())
        .lte("created_at", dateRange.to.toISOString());

      if (selectedLojaId) {
        query = query.filter("venda.loja_id", "eq", selectedLojaId);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });

  const { data: lancamentos, isLoading: loadingLancamentos } = useQuery({
    queryKey: ["lancamentos-dre", dateRange.from, dateRange.to, selectedLojaId],
    enabled: !!tenantId,
    queryFn: async () => {
      let query = supabase
        .from("lancamentos_financeiros")
        .select("*")
        .eq("tenant_id", tenantId!)
        .neq("status", "cancelado")
        .gte("data_pagamento", dateRange.from.toISOString())
        .lte("data_pagamento", dateRange.to.toISOString());

      if (selectedLojaId) {
        query = query.eq("loja_id", selectedLojaId);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });

  const stats = useMemo(() => {
    if (!vendas || !itensVenda || !lancamentos) return null;

    // Receita Bruta: somente vendas ativas/finalizadas, nunca canceladas.
    const receitaBruta = vendas
      .filter((v) => v.status !== "cancelada")
      .reduce((acc, v) => acc + (v.total || 0), 0);

    // Deduções: cancelamentos não entram na DRE como receita nem como dedução duplicada.
    const deducoes = vendas
      .filter((v) => v.status === "devolvida")
      .reduce((acc, v) => acc + (v.total || 0), 0);

    // Receita Líquida
    const receitaLiquida = receitaBruta - deducoes;

    // CMV: usa custo_unitario snapshotado no momento da venda (preserva DRE histórica).
    // Fallback para preco_custo atual apenas em vendas antigas sem snapshot.
    const cmv = itensVenda.reduce((acc, item) => {
      if ((item.venda as any)?.status === "cancelada") return acc;
      const custoSnapshot = (item as any).custo_unitario;
      const precoCusto =
        custoSnapshot !== null && custoSnapshot !== undefined
          ? custoSnapshot
          : (item.produto as any)?.preco_custo || 0;
      return acc + precoCusto * (item.quantidade || 0);
    }, 0);

    // Lucro Bruto
    const lucroBruto = receitaLiquida - cmv;

    // Despesas Operacionais: Manually inserted expenses (tipo 'saida')
    const despesasOperacionais = lancamentos
      .filter((l) => ["despesa", "saida"].includes(l.tipo) && l.status === "pago")
      .reduce((acc, l) => acc + (l.valor || 0), 0);

    // Lucro Operacional
    const lucroOperacional = lucroBruto - despesasOperacionais;

    // Margem %
    const margem = receitaBruta > 0 ? (lucroOperacional / receitaBruta) * 100 : 0;

    return {
      receitaBruta,
      deducoes,
      receitaLiquida,
      cmv,
      lucroBruto,
      despesasOperacionais,
      lucroOperacional,
      margem,
    };
  }, [vendas, itensVenda, lancamentos]);

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(val / 100);
  };

  const iniISO = dateRange.from.toISOString();
  const fimISO = dateRange.to.toISOString();
  const taxas = useQuery({
    queryKey: ["dre-taxas", tenantId, iniISO, fimISO],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data } = await (supabase as any)
        .from("pagamentos_venda")
        .select("taxa_valor")
        .eq("tenant_id", tenantId!)
        .gte("created_at", iniISO)
        .lte("created_at", fimISO);
      return (data ?? []).reduce((a: number, x: any) => a + (x.taxa_valor || 0), 0) as number;
    },
  });
  const fluxo6 = useQuery({
    queryKey: ["dre-fluxo6", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const meses = Array.from({ length: 6 }, (_, i) => subMonths(new Date(), 5 - i));
      return Promise.all(
        meses.map(async (d) => {
          const { data } = await supabase
            .from("vendas")
            .select("total")
            .eq("tenant_id", tenantId!)
            .eq("status", "finalizada")
            .gte("created_at", startOfMonth(d).toISOString())
            .lte("created_at", endOfMonth(d).toISOString());
          return {
            mes: format(d, "MMM", { locale: ptBR }),
            v: (data ?? []).reduce((a, x: any) => a + (x.total || 0), 0),
          };
        }),
      );
    },
  });
  const proximo = useQuery({
    queryKey: ["dre-proximo", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const prox = addMonths(new Date(), 1);
      const [par, fix] = await Promise.all([
        supabase
          .from("crediario_parcelas")
          .select("valor")
          .eq("tenant_id", tenantId!)
          .eq("status", "pendente")
          .gte("data_vencimento", format(startOfMonth(prox), "yyyy-MM-dd"))
          .lte("data_vencimento", format(endOfMonth(prox), "yyyy-MM-dd")),
        (supabase as any)
          .from("custos")
          .select("valor")
          .eq("tenant_id", tenantId!)
          .eq("tipo", "fixo")
          .eq("ativo", true),
      ]);
      const soma = (l: any[] | null) => (l ?? []).reduce((a, x) => a + (x.valor || 0), 0);
      return { entra: soma(par.data), fixas: soma(fix.data) };
    },
  });

  const comissoes = (lancamentos ?? [])
    .filter(
      (l) =>
        ["despesa", "saida"].includes(l.tipo) &&
        l.status === "pago" &&
        String((l as any).categoria ?? "")
          .toLowerCase()
          .includes("comiss"),
    )
    .reduce((a, l) => a + (l.valor || 0), 0);
  const base = stats?.receitaLiquida || 0;
  const taxasV = taxas.data ?? 0;
  const lucroBrutoV = base - (stats?.cmv || 0) - taxasV;
  const fixasV = Math.max(0, (stats?.despesasOperacionais || 0) - comissoes);
  const linhas = [
    { label: "Vendas", valor: base, forte: true, neg: false },
    { label: "Custo das peças", valor: stats?.cmv || 0, neg: true },
    { label: "Taxas de cartão", valor: taxasV, neg: true },
    { label: "Lucro bruto", valor: lucroBrutoV, forte: true, neg: lucroBrutoV < 0 },
    { label: "Despesas fixas", valor: fixasV, neg: true },
    { label: "Comissões", valor: comissoes, neg: true },
    {
      label: "Sobrou no mês",
      valor: lucroBrutoV - fixasV - comissoes,
      forte: true,
      neg: lucroBrutoV - fixasV - comissoes < 0,
    },
  ];

  const isLoading = loadingVendas || loadingItens || loadingLancamentos;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Resultado e fluxo"
        sub="Quanto a loja realmente ganhou, sem precisar ler um balanço."
        actions={
          <>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className="bg-white border-slate-200 font-bold text-slate-700"
                >
                  <Calendar className="w-4 h-4 mr-2 text-slate-400" />
                  {format(dateRange.from, "dd/MM/yyyy", { locale: ptBR })} -{" "}
                  {format(dateRange.to, "dd/MM/yyyy", { locale: ptBR })}
                  <ChevronDown className="w-4 h-4 ml-2 text-slate-400" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="end">
                <div className="p-4 border-b border-slate-100 flex gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-[10px] font-black uppercase"
                    onClick={() =>
                      setDateRange({ from: startOfMonth(new Date()), to: endOfMonth(new Date()) })
                    }
                  >
                    Este Mês
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-[10px] font-black uppercase"
                    onClick={() =>
                      setDateRange({
                        from: startOfMonth(subMonths(new Date(), 1)),
                        to: endOfMonth(subMonths(new Date(), 1)),
                      })
                    }
                  >
                    Mês Passado
                  </Button>
                </div>
                <CalendarComponent
                  initialFocus
                  mode="range"
                  selected={{ from: dateRange.from, to: dateRange.to }}
                  onSelect={(range: any) => {
                    if (range?.from && range?.to) {
                      setDateRange({ from: range.from, to: range.to });
                    } else if (range?.from) {
                      setDateRange({ from: range.from, to: range.from });
                    }
                  }}
                  numberOfMonths={2}
                />
              </PopoverContent>
            </Popover>
            <Button variant="outline" className="h-10 rounded-lg" onClick={() => window.print()}>
              Exportar PDF
            </Button>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
        <V2Card
          title="Resultado do período"
          right={
            <span className="text-[13px] text-[#667085]">
              {format(dateRange.from, "dd/MM", { locale: ptBR })} a{" "}
              {format(dateRange.to, "dd/MM", { locale: ptBR })}
            </span>
          }
        >
          <div className="grid grid-cols-[1.4fr_1fr_0.5fr] gap-3 border-b border-[#E4E7EC] py-2 text-xs font-medium text-[#667085]">
            <span className="capitalize">{format(dateRange.from, "MMMM", { locale: ptBR })}</span>
            <span>Valor</span>
            <span>%</span>
          </div>
          {linhas.map((r) => (
            <div
              key={r.label}
              className="grid grid-cols-[1.4fr_1fr_0.5fr] gap-3 border-b border-[#EAECF0] py-3 text-sm last:border-0"
            >
              <span className={cn(r.forte ? "font-semibold text-[#101828]" : "text-[#475467]")}>
                {r.label}
              </span>
              <span className={cn("tabular-nums", r.forte && "font-semibold")}>
                {r.neg ? "− " : ""}
                {formatCurrency(Math.abs(r.valor))}
              </span>
              <span className="text-[#475467]">
                {base > 0 ? Math.round((Math.abs(r.valor) / base) * 100) : 0}%
              </span>
            </div>
          ))}
        </V2Card>

        <V2Card
          title="Fluxo de caixa"
          right={<span className="text-[13px] text-[#667085]">vendas por mês, em R$ mil</span>}
        >
          <div className="flex h-44 items-end gap-3">
            {(fluxo6.data ?? []).map((m, i, arr) => {
              const max = Math.max(1, ...arr.map((x) => x.v));
              return (
                <div key={m.mes} className="flex flex-1 flex-col items-center justify-end gap-1.5">
                  <div
                    className={cn(
                      "w-full rounded-t",
                      i === arr.length - 1 ? "bg-[#1A56DB]" : "bg-[#C7D7FE]",
                    )}
                    style={{ height: `${Math.max(3, (m.v / max) * 100)}%` }}
                    title={formatCurrency(m.v)}
                  />
                  <span className="text-[11px] text-[#667085] capitalize">{m.mes}</span>
                </div>
              );
            })}
          </div>
          <div className="mt-3 rounded-lg bg-[#ECFDF3] px-3 py-2.5 text-[13px] text-[#067647]">
            No próximo mês entram {formatCurrency(proximo.data?.entra ?? 0)} em parcelas a receber e
            saem {formatCurrency(proximo.data?.fixas ?? 0)} de despesas fixas.
          </div>
        </V2Card>
      </div>
    </div>
  );
}
