/**
 * VENDY360-DOC — DRE
 * Arquivo: src/routes/app/financeiro/dre.tsx
 *
 * Demonstração de Resultados do Exercício.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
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
import { format, startOfMonth, endOfMonth, subMonths } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { StatStrip, V2Card } from "@/components/layout/v2";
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

  const dreLines = [
    { label: "Receita Bruta", valor: stats?.receitaBruta || 0, tipo: "positivo", negrito: true },
    {
      label: "(−) Deduções (Cancelamentos/Devoluções)",
      valor: -(stats?.deducoes || 0),
      tipo: "negativo",
    },
    {
      label: "(=) Receita Líquida",
      valor: stats?.receitaLiquida || 0,
      tipo: "subtotal",
      negrito: true,
    },
    { label: "(−) CMV (Custo das Mercadorias)", valor: -(stats?.cmv || 0), tipo: "negativo" },
    { label: "(=) Lucro Bruto", valor: stats?.lucroBruto || 0, tipo: "subtotal", negrito: true },
    {
      label: "(−) Despesas Operacionais",
      valor: -(stats?.despesasOperacionais || 0),
      tipo: "negativo",
    },
    {
      label: "(=) Lucro Operacional",
      valor: stats?.lucroOperacional || 0,
      tipo: "total",
      negrito: true,
    },
  ];

  const isLoading = loadingVendas || loadingItens || loadingLancamentos;

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="min-w-0">
          <h1>DRE e fluxo de caixa</h1>
          <p className="text-sm text-[#475467]">
            O resultado da loja: o que entrou, o que saiu e o que sobrou.
          </p>
        </div>

        <div className="flex items-center gap-2">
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
        </div>
      </div>

      <StatStrip
        items={[
          ["Receita bruta", isLoading ? "..." : formatCurrency(stats?.receitaBruta || 0)],
          [
            "Despesas",
            isLoading
              ? "..."
              : formatCurrency(
                  (stats?.deducoes || 0) + (stats?.cmv || 0) + (stats?.despesasOperacionais || 0),
                ),
          ],
          ["Lucro operacional", isLoading ? "..." : formatCurrency(stats?.lucroOperacional || 0)],
          ["Margem", isLoading ? "..." : `${(stats?.margem ?? 0).toFixed(1)}%`],
        ]}
      />

      <V2Card title="Resultado do período">
        <div>
          {dreLines.map((row, i) => (
            <div
              key={i}
              className={cn(
                "flex items-center justify-between gap-3 py-3 border-b border-[#EAECF0] text-sm",
                row.tipo === "subtotal" && "pl-4",
                row.tipo === "total" && "bg-[#F9FAFB] px-3 -mx-3 rounded-lg border-b-0",
              )}
            >
              <span className={cn(row.negrito ? "font-semibold text-[#101828]" : "text-[#475467]")}>
                {row.label}
              </span>
              <span
                className={cn(
                  "font-semibold tabular-nums",
                  row.valor < 0 ? "text-[#B42318]" : "text-[#101828]",
                  row.valor === 0 && "text-[#98A2B3]",
                  row.tipo === "total" && "text-[#1A56DB]",
                )}
              >
                {formatCurrency(row.valor)}
              </span>
            </div>
          ))}
        </div>
        <div className="mt-4 rounded-lg bg-[#EEF3FF] px-3 py-2 text-sm text-[#1A44B4]">
          Margem operacional final: <b>{(stats?.margem ?? 0).toFixed(2)}%</b>
        </div>
      </V2Card>
    </div>
  );
}
