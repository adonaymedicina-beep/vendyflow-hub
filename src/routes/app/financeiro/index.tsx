/**
 * VENDY360-DOC — Financeiro — Visão Geral
 * Arquivo: src/routes/app/financeiro/index.tsx
 *
 * Dashboard financeiro com 6 KPIs e gráfico de fluxo de caixa (6 meses).
 */

import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { Skeleton } from "@/components/ui/skeleton";
import type { ReactNode } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import {
  startOfMonth,
  endOfMonth,
  subMonths,
  addDays,
  format,
} from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  IconCurrencyDollar,
  IconTrendingDown,
  IconTrendingUp,
  IconTag,
  IconCalendarDue,
  IconAlertCircle,
} from "@tabler/icons-react";

export const Route = createFileRoute("/app/financeiro/")({
  component: FinanceiroDashboard,
});

const brl = (centavos: number) =>
  (centavos / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

function FinanceiroDashboard() {
  const { tenantId } = useTenant();
  const now = new Date();
  const mesAtual = format(now, "yyyy-MM");
  const subtitulo = `Resumo mensal · ${format(now, "MMMM yyyy", { locale: ptBR })}`;

  const inicioMes = startOfMonth(now).toISOString();
  const fimMes = endOfMonth(now).toISOString();
  const inicioMesDate = startOfMonth(now).toISOString().slice(0, 10);
  const fimMesDate = endOfMonth(now).toISOString().slice(0, 10);

  const { data: receita, isLoading: lReceita } = useQuery({
    queryKey: ["fin-receita", tenantId, mesAtual],
    queryFn: async () => {
      const { data } = await supabase
        .from("vendas")
        .select("total")
        .eq("tenant_id", tenantId!)
        .eq("status", "finalizada")
        .neq("status", "cancelada")
        .gte("created_at", inicioMes)
        .lte("created_at", fimMes);
      return data?.reduce((acc, v: any) => acc + (v.total || 0), 0) ?? 0;
    },
    enabled: !!tenantId,
  });

  const { data: despesas, isLoading: lDespesas } = useQuery({
    queryKey: ["fin-despesas", tenantId, mesAtual],
    queryFn: async () => {
      const { data } = await supabase
        .from("lancamentos_financeiros")
        .select("valor")
        .eq("tenant_id", tenantId!)
        .eq("tipo", "despesa")
        .gte("data_vencimento", inicioMesDate)
        .lte("data_vencimento", fimMesDate);
      return data?.reduce((acc, l: any) => acc + (l.valor || 0), 0) ?? 0;
    },
    enabled: !!tenantId,
  });

  const { data: ticketData, isLoading: lTicket } = useQuery({
    queryKey: ["fin-ticket", tenantId, mesAtual],
    queryFn: async () => {
      const { data } = await supabase
        .from("vendas")
        .select("total")
        .eq("tenant_id", tenantId!)
        .eq("status", "finalizada")
        .neq("status", "cancelada")
        .gte("created_at", inicioMes)
        .lte("created_at", fimMes);
      if (!data || data.length === 0) return { ticket: 0, count: 0 };
      const soma = data.reduce((acc, v: any) => acc + (v.total || 0), 0);
      return { ticket: Math.round(soma / data.length), count: data.length };
    },
    enabled: !!tenantId,
  });

  const { data: aReceber, isLoading: lAReceber } = useQuery({
    queryKey: ["fin-a-receber", tenantId],
    queryFn: async () => {
      try {
        const hoje = new Date().toISOString().slice(0, 10);
        const em30 = addDays(new Date(), 30).toISOString().slice(0, 10);
        const { data } = await supabase
          .from("parcelas_crediario" as any)
          .select("valor")
          .eq("tenant_id", tenantId!)
          .eq("status", "pendente")
          .gte("data_vencimento", hoje)
          .lte("data_vencimento", em30);
        return {
          total: data?.reduce((a: number, p: any) => a + (p.valor || 0), 0) ?? 0,
          count: data?.length ?? 0,
        };
      } catch {
        return { total: 0, count: 0 };
      }
    },
    enabled: !!tenantId,
  });

  const { data: inadimplencia, isLoading: lInad } = useQuery({
    queryKey: ["fin-inadimplencia", tenantId],
    queryFn: async () => {
      try {
        const hoje = new Date().toISOString().slice(0, 10);
        const { data } = await supabase
          .from("parcelas_crediario" as any)
          .select("valor, cliente_id")
          .eq("tenant_id", tenantId!)
          .eq("status", "pendente")
          .lt("data_vencimento", hoje);
        const clientes = new Set(data?.map((p: any) => p.cliente_id));
        return {
          total: data?.reduce((a: number, p: any) => a + (p.valor || 0), 0) ?? 0,
          clientes: clientes.size,
        };
      } catch {
        return { total: 0, clientes: 0 };
      }
    },
    enabled: !!tenantId,
  });

  const { data: fluxo = [], isLoading: lFluxo } = useQuery({
    queryKey: ["fin-fluxo", tenantId],
    queryFn: async () => {
      const meses = Array.from({ length: 6 }, (_, i) => {
        const d = subMonths(new Date(), 5 - i);
        return {
          mes: format(d, "MMM", { locale: ptBR }),
          inicio: startOfMonth(d).toISOString(),
          fim: endOfMonth(d).toISOString(),
          inicioDate: startOfMonth(d).toISOString().slice(0, 10),
          fimDate: endOfMonth(d).toISOString().slice(0, 10),
        };
      });

      const results = await Promise.all(
        meses.map(async (m) => {
          const [{ data: vendas }, { data: desp }] = await Promise.all([
            supabase
              .from("vendas")
              .select("total")
              .eq("tenant_id", tenantId!)
              .eq("status", "finalizada")
              .neq("status", "cancelada")
              .gte("created_at", m.inicio)
              .lte("created_at", m.fim),
            supabase
              .from("lancamentos_financeiros")
              .select("valor")
              .eq("tenant_id", tenantId!)
              .eq("tipo", "despesa")
              .gte("data_vencimento", m.inicioDate)
              .lte("data_vencimento", m.fimDate),
          ]);
          return {
            mes: m.mes,
            receita: Math.round(
              (vendas?.reduce((a, v: any) => a + (v.total || 0), 0) ?? 0) / 100,
            ),
            despesas: Math.round(
              (desp?.reduce((a, d: any) => a + (d.valor || 0), 0) ?? 0) / 100,
            ),
          };
        }),
      );
      return results;
    },
    enabled: !!tenantId,
  });

  const receitaV = receita ?? 0;
  const despesasV = despesas ?? 0;
  const lucro = receitaV - despesasV;
  const margem = receitaV > 0 ? ((lucro / receitaV) * 100).toFixed(1) : "0";

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
          Financeiro
        </h1>
        <p className="text-sm text-slate-500 mt-1 capitalize">{subtitulo}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <KpiCard
          label="Receita bruta"
          value={brl(receitaV)}
          sub={`${ticketData?.count ?? 0} vendas no mês`}
          icon={<IconCurrencyDollar size={18} className="text-slate-400" />}
          isLoading={lReceita}
        />
        <KpiCard
          label="Despesas totais"
          value={brl(despesasV)}
          sub="Lançamentos do mês"
          icon={<IconTrendingDown size={18} className="text-slate-400" />}
          isLoading={lDespesas}
        />
        <KpiCard
          label="Lucro líquido"
          value={brl(lucro)}
          sub={`Margem ${margem}%`}
          subColor={lucro >= 0 ? "up" : "down"}
          icon={<IconTrendingUp size={18} className="text-slate-400" />}
          isLoading={lReceita || lDespesas}
        />
        <KpiCard
          label="Ticket médio"
          value={brl(ticketData?.ticket ?? 0)}
          sub={`${ticketData?.count ?? 0} vendas`}
          icon={<IconTag size={18} className="text-slate-400" />}
          isLoading={lTicket}
        />
        <KpiCard
          label="A receber"
          value={brl(aReceber?.total ?? 0)}
          sub={`${aReceber?.count ?? 0} parcelas em 30 dias`}
          icon={<IconCalendarDue size={18} className="text-slate-400" />}
          isLoading={lAReceber}
        />
        <KpiCard
          label="Inadimplência"
          value={brl(inadimplencia?.total ?? 0)}
          sub={`${inadimplencia?.clientes ?? 0} clientes em atraso`}
          subColor={inadimplencia?.total ? "down" : "muted"}
          icon={<IconAlertCircle size={18} className="text-slate-400" />}
          isLoading={lInad}
        />
      </div>

      <div className="border border-slate-200 rounded-xl bg-white p-5">
        <div className="mb-4">
          <h2 className="text-sm font-semibold text-slate-900">
            Fluxo de caixa
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Receita vs Despesas · últimos 6 meses
          </p>
        </div>
        {lFluxo ? (
          <Skeleton className="h-[240px] w-full" />
        ) : (
          <>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={fluxo} barGap={4} barCategoryGap="30%">
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#f1f5f9"
                />
                <XAxis
                  dataKey="mes"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: "#94a3b8" }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: "#94a3b8" }}
                  tickFormatter={(v) =>
                    `R$${v >= 1000 ? (v / 1000).toFixed(0) + "k" : v}`
                  }
                />
                <Tooltip
                  formatter={(value: number, name: string) => [
                    `R$ ${value.toLocaleString("pt-BR")}`,
                    name === "receita" ? "Receita" : "Despesas",
                  ]}
                  contentStyle={{
                    borderRadius: 8,
                    border: "0.5px solid #e2e8f0",
                    fontSize: 12,
                  }}
                />
                <Bar
                  dataKey="receita"
                  name="receita"
                  fill="#4F3EF5"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="despesas"
                  name="despesas"
                  fill="#FCA5A5"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
            <div className="flex gap-4 mt-3">
              <div className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-sm bg-[#4F3EF5]" />
                <span className="text-xs text-slate-500">Receita</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-sm bg-[#FCA5A5]" />
                <span className="text-xs text-slate-500">Despesas</span>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

interface KpiCardProps {
  label: string;
  value: string;
  sub: string;
  subColor?: "muted" | "up" | "down";
  icon: ReactNode;
  isLoading: boolean;
}

function KpiCard({
  label,
  value,
  sub,
  subColor = "muted",
  icon,
  isLoading,
}: KpiCardProps) {
  const subClass =
    subColor === "up"
      ? "text-emerald-600"
      : subColor === "down"
        ? "text-red-600"
        : "text-slate-500";

  return (
    <div className="border border-slate-200 rounded-xl bg-white p-5">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          {label}
        </span>
        {icon}
      </div>
      {isLoading ? (
        <Skeleton className="h-7 w-28 mt-2" />
      ) : (
        <div className="text-2xl font-semibold text-slate-900 mt-2">
          {value}
        </div>
      )}
      <div className={`text-sm mt-1 ${subClass}`}>{sub}</div>
    </div>
  );
}
