/**
 * VENDY360-DOC — Gráfico de Vendas
 * Arquivo: src/components/dashboard/SalesChart.tsx
 *
 * Gráfico Recharts de vendas no tempo, alimentado por dados reais do Supabase.
 */

import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Area,
  ComposedChart,
  ReferenceLine,
} from "recharts";

interface SalesChartProps {
  tenantId?: string;
  lojaId?: string | null;
  vendedorId?: string | null;
  dateFrom?: Date;
  dateTo?: Date;
  period?: "7d" | "14d" | "30d";
}

const startOfDay = (date: Date) => {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
};

const endOfDay = (date: Date) => {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
};

const CustomTooltip = ({ active, payload, label, media }: any) => {
  if (!active || !payload?.length) return null;
  const v = payload[0].value as number;
  const diff = media > 0 ? (((v - media) / media) * 100).toFixed(0) : "0";
  const up = v >= media;
  return (
    <div className="rounded-xl border border-[#1A56DB]/20 bg-white shadow-xl px-3 py-2 min-w-[140px]">
      <div className="text-[10px] font-bold uppercase tracking-wider text-[#6B7280]">{label}</div>
      <div className="text-[16px] font-extrabold text-[#0D1117]">
        R$ {v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
      </div>
      <div className={`text-[10px] font-bold ${up ? "text-emerald-600" : "text-red-500"}`}>
        {up ? "▲" : "▼"} {diff}% vs média
      </div>
    </div>
  );
};

export function SalesChart({ tenantId, lojaId, vendedorId, dateFrom, dateTo, period }: SalesChartProps) {
  // Se `period` for definido, ele tem precedência sobre dateFrom/dateTo.
  const effectiveFrom = period
    ? (() => {
        const days = period === "7d" ? 7 : period === "14d" ? 14 : 30;
        const d = new Date();
        d.setDate(d.getDate() - days);
        d.setHours(0, 0, 0, 0);
        return d;
      })()
    : dateFrom
      ? startOfDay(dateFrom)
      : undefined;
  const effectiveTo = period ? endOfDay(new Date()) : dateTo ? endOfDay(dateTo) : undefined;
  const { data: rawData = [] } = useQuery({
    queryKey: [
      "sales-chart",
      tenantId,
      lojaId,
      vendedorId,
      effectiveFrom?.toISOString(),
      effectiveTo?.toISOString(),
    ],
    enabled: !!tenantId,
    staleTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
    refetchInterval: 15 * 1000,
    queryFn: async () => {
      if (!tenantId) return [] as { d: string; v: number }[];
      let q = supabase
        .from("vendas")
        .select("created_at, total")
        .eq("tenant_id", tenantId)
        .eq("status", "finalizada")
        .neq("status", "cancelada");
      if (lojaId) q = q.eq("loja_id", lojaId);
      if (vendedorId) q = q.eq("vendedor_id", vendedorId);
      if (effectiveFrom) q = q.gte("created_at", effectiveFrom.toISOString());
      if (effectiveTo) q = q.lte("created_at", effectiveTo.toISOString());
      const { data, error } = await q.order("created_at", { ascending: true });
      if (error) return [];
      // `total` é armazenado em centavos.
      const byDay: Record<string, number> = {};
      for (const v of data ?? []) {
        const d = new Date((v as any).created_at).toLocaleDateString("pt-BR", {
          day: "2-digit",
          month: "2-digit",
        });
        byDay[d] = (byDay[d] ?? 0) + ((v as any).total ?? 0) / 100;
      }
      return Object.entries(byDay).map(([d, v]) => ({ d, v: Math.round(v * 100) / 100 }));
    },
  });

  const media = rawData.length
    ? rawData.reduce((s, p) => s + p.v, 0) / rawData.length
    : 0;
  const maxIdx = rawData.length
    ? rawData.reduce((m, p, i) => (p.v > rawData[m].v ? i : m), 0)
    : 0;

  const CustomDot = (props: any) => {
    const { cx, cy, index } = props;
    if (index === maxIdx && rawData.length > 0) {
      return (
        <g>
          <circle cx={cx} cy={cy} r={10} fill="#1A56DB" fillOpacity={0.15} />
          <circle cx={cx} cy={cy} r={6} fill="#1A56DB" stroke="white" strokeWidth={2.5} />
        </g>
      );
    }
    return <circle cx={cx} cy={cy} r={4} fill="white" stroke="#1A56DB" strokeWidth={2.5} />;
  };

  const TopLabel = (props: any) => {
    const { x, y, value, index } = props;
    if (index !== maxIdx) return null;
    return (
      <g transform={`translate(${x}, ${y - 18})`}>
        <rect x={-32} y={-12} width={64} height={20} rx={10} fill="#0D1117" />
        <text x={0} y={2} textAnchor="middle" fill="white" fontSize={10} fontWeight={800}>
          R$ {Number(value).toLocaleString("pt-BR")}
        </text>
      </g>
    );
  };

  if (!rawData.length) {
    return (
      <div className="h-[220px] w-full flex items-center justify-center text-[12px] text-[#9CA3AF]">
        Sem vendas no período selecionado
      </div>
    );
  }

  const maxV = Math.max(...rawData.map((p) => p.v));
  const domainMax = Math.ceil(maxV * 1.2) || 100;

  return (
    <div className="h-[220px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={rawData} margin={{ top: 28, right: 16, bottom: 0, left: -6 }}>
          <defs>
            <linearGradient id="vGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1A56DB" stopOpacity={0.32} />
              <stop offset="60%" stopColor="#1A56DB" stopOpacity={0.08} />
              <stop offset="100%" stopColor="#1A56DB" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="lineGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#60A5FA" />
              <stop offset="100%" stopColor="#1A56DB" />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#F3F4F6" vertical={false} strokeDasharray="4 4" />
          <XAxis
            dataKey="d"
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 11, fill: "#9CA3AF", fontWeight: 600 }}
            dy={4}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 11, fill: "#9CA3AF", fontWeight: 600 }}
            tickFormatter={(v) => `R$${v}`}
            domain={[0, domainMax]}
            width={56}
          />
          <Tooltip
            content={<CustomTooltip media={media} />}
            cursor={{ stroke: "#1A56DB", strokeWidth: 1, strokeDasharray: "3 3" }}
          />
          <ReferenceLine
            y={media}
            stroke="#1A56DB"
            strokeOpacity={0.5}
            strokeDasharray="6 4"
            strokeWidth={1.5}
            label={{
              value: `Média R$${media.toFixed(0)}`,
              position: "insideTopRight",
              fill: "#1A56DB",
              fontSize: 10,
              fontWeight: 800,
            }}
          />
          <Area type="monotone" dataKey="v" stroke="none" fill="url(#vGrad)" />
          <Line
            type="monotone"
            dataKey="v"
            stroke="url(#lineGrad)"
            strokeWidth={3}
            dot={<CustomDot />}
            activeDot={{ r: 7, fill: "#1A56DB", stroke: "white", strokeWidth: 3 }}
            label={<TopLabel />}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
