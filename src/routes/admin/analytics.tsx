/**
 * VENDY360-DOC — Platform Admin · Analytics
 * Arquivo: src/routes/admin/analytics.tsx
 *
 * Área de investigação (o Dashboard é a visão rápida): evolução de tenants,
 * distribuição por plano e receita recorrente por plano, com filtro de período
 * e exportação CSV.
 */

import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Download, LineChart as LineChartIcon } from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AdminPageHeader,
  EmptyState,
  ErrorState,
  KpiSkeleton,
} from "@/components/admin/AdminStates";
import { toDateISO } from "@/lib/format";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/admin/analytics")({
  component: AnalyticsPage,
});

const PERIODS = [
  { value: "30", label: "30 dias" },
  { value: "90", label: "90 dias" },
  { value: "365", label: "12 meses" },
];

interface Tenant {
  id: string;
  store_name: string;
  plan: string;
  status: string;
  created_at: string;
}

interface SubRow {
  plan: string | null;
  price_cents: number | null;
  status: string;
  billing_cycle: string;
}

function AnalyticsPage() {
  const [period, setPeriod] = useState("90");
  const [planFilter, setPlanFilter] = useState("todos");
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [subs, setSubs] = useState<SubRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(false);
    const since = new Date(Date.now() - Number(period) * 86400000).toISOString();
    const [t, s] = await Promise.all([
      supabase
        .from("tenants")
        .select("id, store_name, plan, status, created_at")
        .gte("created_at", since)
        .order("created_at", { ascending: true }),
      supabase.from("subscriptions").select("plan, price_cents, status, billing_cycle"),
    ]);
    if (t.error || s.error) {
      console.error(t.error ?? s.error);
      setError(true);
      setLoading(false);
      return;
    }
    setTenants((t.data ?? []) as Tenant[]);
    setSubs((s.data ?? []) as SubRow[]);
    setLoading(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [period]);

  const visibleTenants = useMemo(
    () => tenants.filter((t) => planFilter === "todos" || t.plan === planFilter),
    [tenants, planFilter],
  );

  const growth = useMemo(() => {
    const buckets = new Map<string, number>();
    for (const t of visibleTenants) {
      const d = new Date(t.created_at);
      // Os dois formatos precisam sair do mesmo fuso: o bucket mensal usava hora
      // local e o diário usava UTC, então cadastros noturnos caíam num dia e num
      // mês diferentes do que a linha do gráfico indicava.
      const key = period === "365" ? toDateISO(d).slice(0, 7) : toDateISO(d);
      buckets.set(key, (buckets.get(key) ?? 0) + 1);
    }
    let acc = 0;
    return [...buckets.entries()]
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .map(([label, novos]) => {
        acc += novos;
        return { label, novos, acumulado: acc };
      });
  }, [visibleTenants, period]);

  const mrrByPlan = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of subs) {
      if (s.status !== "active" && s.status !== "trialing") continue;
      const plan = s.plan ?? "sem plano";
      const monthly =
        (s.price_cents ?? 0) /
        100 /
        (s.billing_cycle === "annual" || s.billing_cycle === "anual" ? 12 : 1);
      map.set(plan, (map.get(plan) ?? 0) + monthly);
    }
    return [...map.entries()].map(([plan, valor]) => ({ plan, valor: Math.round(valor) }));
  }, [subs]);

  const kpis = useMemo(() => {
    const ativos = visibleTenants.filter((t) => t.status === "active").length;
    const trials = visibleTenants.filter((t) => t.status === "trial").length;
    const cancelados = visibleTenants.filter((t) => t.status.startsWith("cancel")).length;
    const mrr = mrrByPlan.reduce((s, r) => s + r.valor, 0);
    return [
      { label: "MRR estimado", value: `R$ ${mrr.toLocaleString("pt-BR")}` },
      { label: "ARR estimado", value: `R$ ${(mrr * 12).toLocaleString("pt-BR")}` },
      { label: "Novos tenants", value: String(visibleTenants.length) },
      {
        label: "Ativos / Trial / Cancel.",
        value: `${ativos} / ${trials} / ${cancelados}`,
      },
    ];
  }, [visibleTenants, mrrByPlan]);

  // Exporta a série de crescimento em CSV (valores sanitizados)
  const exportCsv = () => {
    const header = "periodo;novos_tenants;acumulado";
    const lines = growth.map((g) => `${g.label};${g.novos};${g.acumulado}`);
    const blob = new Blob([[header, ...lines].join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `vendy360-analytics-${period}d.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <AdminPageHeader
        title="Analytics"
        description="Receita, clientes e uso do produto ao longo do tempo."
        actions={
          <>
            <Select value={planFilter} onValueChange={setPlanFilter}>
              <SelectTrigger className="h-10 w-40 rounded-xl bg-white border-slate-200 font-black text-xs">
                <SelectValue placeholder="Plano" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos os planos</SelectItem>
                <SelectItem value="basico">Básico</SelectItem>
                <SelectItem value="starter">Starter</SelectItem>
                <SelectItem value="profissional">Profissional</SelectItem>
                <SelectItem value="empresarial">Empresarial</SelectItem>
              </SelectContent>
            </Select>
            <Select value={period} onValueChange={setPeriod}>
              <SelectTrigger className="h-10 w-32 rounded-xl bg-white border-slate-200 font-black text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PERIODS.map((p) => (
                  <SelectItem key={p.value} value={p.value}>
                    {p.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              className="h-10 rounded-xl font-black text-xs"
              onClick={exportCsv}
              disabled={growth.length === 0}
            >
              <Download className="w-4 h-4 mr-2" />
              Exportar
            </Button>
          </>
        }
      />

      {loading ? (
        <KpiSkeleton />
      ) : error ? (
        <ErrorState onRetry={load} />
      ) : (
        <div className="space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
            {kpis.map((k) => (
              <Card key={k.label} className="border-none shadow-sm bg-white rounded-[24px]">
                <CardContent className="pt-6">
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                    {k.label}
                  </p>
                  <p className="text-2xl font-black text-slate-900 mt-1">{k.value}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card className="border-none shadow-sm bg-white rounded-[28px]">
            <CardContent className="p-8">
              <h3 className="text-sm font-black text-slate-900 mb-6">Crescimento de tenants</h3>
              {growth.length === 0 ? (
                <EmptyState
                  icon={<LineChartIcon className="w-5 h-5" />}
                  title="Sem novos tenants no período"
                  description="Escolha um período maior para visualizar a evolução."
                  className="border-none"
                />
              ) : (
                <div className="h-[320px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={growth}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis
                        dataKey="label"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 10, fontWeight: 700 }}
                      />
                      <YAxis
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 10, fontWeight: 700 }}
                      />
                      <Tooltip />
                      <Area
                        type="monotone"
                        dataKey="acumulado"
                        stroke="#2563eb"
                        fill="#dbeafe"
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-none shadow-sm bg-white rounded-[28px]">
            <CardContent className="p-8">
              <h3 className="text-sm font-black text-slate-900 mb-6">MRR por plano</h3>
              {mrrByPlan.length === 0 ? (
                <EmptyState
                  title="Nenhuma assinatura ativa"
                  description="Quando houver assinaturas ativas, a receita por plano aparece aqui."
                  className="border-none"
                />
              ) : (
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={mrrByPlan}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis
                        dataKey="plan"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 10, fontWeight: 700 }}
                      />
                      <YAxis
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 10, fontWeight: 700 }}
                      />
                      <Tooltip cursor={{ fill: "#f8fafc" }} />
                      <Bar dataKey="valor" fill="#0f172a" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
