/**
 * VENDY360-DOC — Gráfico de MRR (últimos 6 meses)
 * Arquivo: src/components/admin/dashboard/MrrChart.tsx
 */

import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";

const fmtBRL = (cents: number) =>
  (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  });

const MONTHS = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

async function fetchMrrSeries() {
  const start = new Date();
  start.setMonth(start.getMonth() - 5);
  start.setDate(1);
  start.setHours(0, 0, 0, 0);

  const { data } = await supabase
    .from("subscriptions")
    .select("price_cents,current_period_start,created_at,status")
    .eq("status", "active")
    .gte("current_period_start", start.toISOString());

  const buckets: Record<string, number> = {};
  for (let i = 0; i < 6; i++) {
    const d = new Date(start.getFullYear(), start.getMonth() + i, 1);
    const k = `${d.getFullYear()}-${d.getMonth()}`;
    buckets[k] = 0;
  }
  for (const row of data ?? []) {
    const ref = (row as any).current_period_start ?? (row as any).created_at;
    if (!ref) continue;
    const d = new Date(ref);
    const k = `${d.getFullYear()}-${d.getMonth()}`;
    if (k in buckets) buckets[k] += (row as any).price_cents ?? 0;
  }

  return Object.entries(buckets).map(([k, cents]) => {
    const [y, m] = k.split("-").map(Number);
    return {
      label: `${MONTHS[m]}/${String(y).slice(-2)}`,
      valor: cents / 100,
    };
  });
}

export function MrrChart() {
  const { data, isLoading } = useQuery({
    queryKey: ["admin", "mrr-series"],
    queryFn: fetchMrrSeries,
  });

  return (
    <div className="bg-white border border-slate-100 rounded-2xl p-5">
      <div className="mb-4">
        <h3 className="text-sm font-black text-slate-900">MRR — Últimos 6 meses</h3>
        <p className="text-xs font-semibold text-slate-500">
          Soma do valor mensal das assinaturas ativas por mês de ativação.
        </p>
      </div>
      {isLoading ? (
        <Skeleton className="h-[260px] w-full" />
      ) : (
        <div className="h-[260px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data ?? []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 12, fill: "#64748B", fontWeight: 600 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 12, fill: "#64748B", fontWeight: 600 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) =>
                  v >= 1000 ? `${(v / 1000).toFixed(0)}k` : String(v)
                }
              />
              <Tooltip
                cursor={{ fill: "#EEEDFE" }}
                formatter={(v: number) => [fmtBRL(v * 100), "MRR"]}
                contentStyle={{
                  border: "1px solid #E2E8F0",
                  borderRadius: 12,
                  fontSize: 12,
                  fontWeight: 700,
                }}
              />
              <Bar dataKey="valor" fill="#4F3EF5" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
