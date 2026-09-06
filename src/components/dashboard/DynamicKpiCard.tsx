/**
 * VENDY360-DOC — Card de KPI Dinâmico
 * Arquivo: src/components/dashboard/DynamicKpiCard.tsx
 *
 * Card que busca seu valor em tempo real do Supabase de acordo com a métrica selecionada.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toDateISO } from "@/lib/format";
import { KpiCard } from "./KpiCard";
import { CARDS_MAP, type CardKey } from "./cards-registry";

const fmtBRL = (cents: number) =>
  (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
  });

interface Props {
  cardKey: CardKey;
  tenantId?: string;
  lojaId?: string | null;
  vendedorId?: string | null;
  dateFrom?: Date;
  dateTo?: Date;
}

const startOfDayIso = (date: Date) => {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
};

const endOfDayIso = (date: Date) => {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d.toISOString();
};

function getCashMoveValue(movimento: any) {
  const valor = Math.abs(Number(movimento?.valor) || 0);
  if (["saida", "sangria", "estorno", "estorno_cancelamento"].includes(movimento?.tipo)) {
    return -valor;
  }
  return valor;
}

export function DynamicKpiCard({ cardKey, tenantId, lojaId, vendedorId, dateFrom, dateTo }: Props) {
  const def = CARDS_MAP[cardKey];

  const { data, isLoading } = useQuery({
    queryKey: [
      "kpi-card",
      cardKey,
      tenantId,
      lojaId,
      vendedorId,
      dateFrom?.toISOString(),
      dateTo?.toISOString(),
    ],
    enabled: !!tenantId,
    staleTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
    refetchInterval: 90 * 1000,
    queryFn: async () => {
      if (!tenantId) return null;
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);
      const isoFrom = dateFrom ? startOfDayIso(dateFrom) : todayStart.toISOString();
      const isoTo = dateTo ? endOfDayIso(dateTo) : null;
      const metaLabel = dateFrom || dateTo ? "No período" : "Hoje";

      switch (cardKey) {
        case "faturamento_hoje": {
          let q = supabase
            .from("vendas")
            .select("total")
            .eq("tenant_id", tenantId)
            .eq("status", "finalizada")
            .neq("status", "cancelada")
            .gte("created_at", isoFrom);
          if (isoTo) q = q.lte("created_at", isoTo);
          if (lojaId) q = q.eq("loja_id", lojaId);
          if (vendedorId) q = q.eq("vendedor_id", vendedorId);
          const { data } = await q;
          const total = (data ?? []).reduce((s, v: any) => s + (v.total ?? 0), 0);
          return { value: fmtBRL(total), meta: metaLabel };
        }
        case "ticket_medio": {
          let q = supabase
            .from("vendas")
            .select("total")
            .eq("tenant_id", tenantId)
            .eq("status", "finalizada")
            .neq("status", "cancelada")
            .gte("created_at", isoFrom);
          if (isoTo) q = q.lte("created_at", isoTo);
          if (lojaId) q = q.eq("loja_id", lojaId);
          if (vendedorId) q = q.eq("vendedor_id", vendedorId);
          const { data } = await q;
          const arr = data ?? [];
          const total = arr.reduce((s, v: any) => s + (v.total ?? 0), 0);
          const avg = arr.length ? total / arr.length : 0;
          return { value: fmtBRL(avg), meta: `${arr.length} vendas` };
        }
        case "clientes_atendidos": {
          let q = supabase
            .from("vendas")
            .select("cliente_id")
            .eq("tenant_id", tenantId)
            .eq("status", "finalizada")
            .neq("status", "cancelada")
            .gte("created_at", isoFrom);
          if (isoTo) q = q.lte("created_at", isoTo);
          if (lojaId) q = q.eq("loja_id", lojaId);
          if (vendedorId) q = q.eq("vendedor_id", vendedorId);
          const { data } = await q;
          const unique = new Set((data ?? []).map((v: any) => v.cliente_id).filter(Boolean));
          return { value: String(unique.size), meta: metaLabel };
        }
        case "nps_mensal": {
          const monthStart = new Date();
          monthStart.setDate(1);
          monthStart.setHours(0, 0, 0, 0);
          const { data } = await supabase
            .from("nps_respostas")
            .select("nota")
            .eq("tenant_id", tenantId)
            .gte("respondido_em", monthStart.toISOString())
            .not("nota", "is", null);
          const arr = (data ?? []).filter((r: any) => r.nota > 0);
          if (!arr.length) return { value: "—", meta: "0 respostas" };
          const prom = arr.filter((r: any) => r.nota >= 9).length;
          const det = arr.filter((r: any) => r.nota <= 6).length;
          const score = Math.round(((prom - det) / arr.length) * 100);
          return { value: String(score), meta: `${arr.length} respostas` };
        }
        case "numero_vendas": {
          let q = supabase
            .from("vendas")
            .select("id", { count: "exact", head: true })
            .eq("tenant_id", tenantId)
            .eq("status", "finalizada")
            .neq("status", "cancelada")
            .gte("created_at", isoFrom);
          if (isoTo) q = q.lte("created_at", isoTo);
          if (lojaId) q = q.eq("loja_id", lojaId);
          if (vendedorId) q = q.eq("vendedor_id", vendedorId);
          const { count } = await q;
          return { value: String(count ?? 0), meta: metaLabel };
        }
        case "novos_clientes": {
          const weekAgo = new Date();
          weekAgo.setDate(weekAgo.getDate() - 7);
          const { count } = await supabase
            .from("clientes")
            .select("id", { count: "exact", head: true })
            .eq("tenant_id", tenantId)
            .gte("created_at", weekAgo.toISOString());
          return { value: String(count ?? 0), meta: "Últimos 7 dias" };
        }
        case "taxa_retorno": {
          const { data } = await supabase
            .from("clientes")
            .select("vendas_count")
            .eq("tenant_id", tenantId);
          const arr = data ?? [];
          if (!arr.length) return { value: "—", meta: "Sem dados" };
          const recorrentes = arr.filter((c: any) => (c.vendas_count ?? 0) > 1).length;
          const pct = Math.round((recorrentes / arr.length) * 100);
          return { value: `${pct}%`, meta: `${recorrentes}/${arr.length}` };
        }
        case "csat": {
          const monthStart = new Date();
          monthStart.setDate(1);
          const { data } = await supabase
            .from("csat_respostas")
            .select("nota")
            .eq("tenant_id", tenantId)
            .gte("created_at", monthStart.toISOString());
          const arr = data ?? [];
          if (!arr.length) return { value: "—", meta: "0 respostas" };
          const avg = arr.reduce((s, r: any) => s + (r.nota ?? 0), 0) / arr.length;
          return { value: avg.toFixed(1), meta: `${arr.length} respostas` };
        }
        case "clientes_aniversario": {
          const { data } = await supabase
            .from("clientes")
            .select("data_nascimento")
            .eq("tenant_id", tenantId)
            .not("data_nascimento", "is", null);
          const now = new Date();
          const in7 = new Date();
          in7.setDate(in7.getDate() + 7);
          const count = (data ?? []).filter((c: any) => {
            if (!c.data_nascimento) return false;
            const d = new Date(c.data_nascimento);
            const thisYear = new Date(now.getFullYear(), d.getMonth(), d.getDate());
            return thisYear >= now && thisYear <= in7;
          }).length;
          return { value: String(count), meta: "Próximos 7 dias" };
        }
        case "estoque_critico": {
          const { count } = await supabase
            .from("produto_variantes")
            .select("id", { count: "exact", head: true })
            .eq("tenant_id", tenantId)
            .eq("ativo", true)
            .lte("estoque", 3);
          return { value: String(count ?? 0), meta: "≤ 3 unidades" };
        }
        case "sem_movimento": {
          const since = new Date();
          since.setDate(since.getDate() - 30);

          const { data: variantes } = await supabase
            .from("produto_variantes")
            .select("id")
            .eq("tenant_id", tenantId)
            .eq("ativo", true);

          let movQuery = supabase
            .from("movimentacoes_estoque")
            .select("variante_id")
            .eq("tenant_id", tenantId)
            .eq("tipo", "saida")
            .gte("created_at", since.toISOString());
          if (lojaId) movQuery = movQuery.eq("loja_id", lojaId);
          const { data: movimentos } = await movQuery;

          const movimentadas = new Set((movimentos ?? []).map((m: any) => m.variante_id));
          const semMovimento = (variantes ?? []).filter((v: any) => !movimentadas.has(v.id)).length;
          return { value: String(semMovimento), meta: "Últimos 30 dias" };
        }
        case "saldo_caixa": {
          let q = supabase
            .from("caixa_sessoes")
            .select("id, saldo_inicial")
            .eq("tenant_id", tenantId)
            .eq("status", "aberto");
          if (lojaId) q = q.eq("loja_id", lojaId);
          const { data: sessoes } = await q;
          const sessaoIds = (sessoes ?? []).map((c: any) => c.id);
          let movimentos: any[] = [];
          if (sessaoIds.length) {
            const { data } = await supabase
              .from("caixa_movimentacoes")
              .select("tipo, valor")
              .eq("tenant_id", tenantId)
              .in("sessao_id", sessaoIds);
            movimentos = data ?? [];
          }

          const saldoInicial = (sessoes ?? []).reduce((s, c: any) => s + (c.saldo_inicial ?? 0), 0);
          const saldoMovimentos = movimentos.reduce((s, m: any) => s + getCashMoveValue(m), 0);

          return {
            value: fmtBRL(saldoInicial + saldoMovimentos),
            meta: `${(sessoes ?? []).length} caixas abertos`,
          };
        }
        case "contas_receber": {
          const in7 = new Date();
          in7.setDate(in7.getDate() + 7);
          const { data } = await supabase
            .from("lancamentos_financeiros")
            .select("valor")
            .eq("tenant_id", tenantId)
            .eq("tipo", "receita")
            .neq("status", "cancelado")
            .is("data_pagamento", null)
            .lte("data_vencimento", in7.toISOString().slice(0, 10));
          const total = (data ?? []).reduce((s, r: any) => s + (r.valor ?? 0), 0);
          return { value: fmtBRL(total), meta: "Próximos 7 dias" };
        }
        case "contas_pagar": {
          const in7 = new Date();
          in7.setDate(in7.getDate() + 7);
          const { data } = await supabase
            .from("lancamentos_financeiros")
            .select("valor")
            .eq("tenant_id", tenantId)
            .eq("tipo", "despesa")
            .is("data_pagamento", null)
            .lte("data_vencimento", in7.toISOString().slice(0, 10));
          const total = (data ?? []).reduce((s, r: any) => s + (r.valor ?? 0), 0);
          return { value: fmtBRL(total), meta: "Próximos 7 dias" };
        }
        case "inadimplencia": {
          // R-02: enum 'vencido' é fonte da verdade
          const { data } = await supabase
            .from("crediario_parcelas")
            .select("valor")
            .eq("tenant_id", tenantId)
            .eq("status", "vencido");
          const total = (data ?? []).reduce((s, r: any) => s + (r.valor ?? 0), 0);
          return { value: fmtBRL(total), meta: "Em atraso" };
        }
        case "despesas": {
          const monthStart = new Date();
          monthStart.setDate(1);
          const { data } = await supabase
            .from("lancamentos_financeiros")
            .select("valor")
            .eq("tenant_id", tenantId)
            .eq("tipo", "despesa")
            .gte("data_vencimento", monthStart.toISOString().slice(0, 10));
          const total = (data ?? []).reduce((s, r: any) => s + (r.valor ?? 0), 0);
          return { value: fmtBRL(total), meta: "Mês atual" };
        }
        default:
          return { value: "—", meta: "" };
      }
    },
  });

  const value = isLoading ? "…" : (data?.value ?? "—");
  const meta = data?.meta ?? "";

  return <KpiCard icon={def.icon} label={def.label} value={value} meta={meta} />;
}
