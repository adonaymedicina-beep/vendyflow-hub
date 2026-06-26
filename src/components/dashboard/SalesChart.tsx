/**
 * VENDY360-DOC — Gráfico de Vendas
 * Arquivo: src/components/dashboard/SalesChart.tsx
 *
 * Gráfico Recharts de vendas no tempo.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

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

const data = [
  { d: "30/05", v: 180 },
  { d: "31/05", v: 245 },
  { d: "01/06", v: 415 },
  { d: "02/06", v: 610 },
  { d: "03/06", v: 890 },
  { d: "04/06", v: 320 },
  { d: "05/06", v: 882 },
];
const media = 534;
const maxIdx = data.reduce((m, p, i) => (p.v > data[m].v ? i : m), 0);

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  const v = payload[0].value as number;
  const diff = (((v - media) / media) * 100).toFixed(0);
  const up = v >= media;
  return (
    <div className="rounded-xl border border-[#1A56DB]/20 bg-white shadow-xl px-3 py-2 min-w-[140px]">
      <div className="text-[10px] font-bold uppercase tracking-wider text-[#6B7280]">
        {label}
      </div>
      <div className="text-[16px] font-extrabold text-[#0D1117]">
        R$ {v.toLocaleString("pt-BR")}
      </div>
      <div
        className={`text-[10px] font-bold ${
          up ? "text-emerald-600" : "text-red-500"
        }`}
      >
        {up ? "▲" : "▼"} {diff}% vs média
      </div>
    </div>
  );
};

const CustomDot = (props: any) => {
  const { cx, cy, index } = props;
  const isMax = index === maxIdx;
  if (isMax) {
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
  const isMax = index === maxIdx;
  if (!isMax) return null;
  return (
    <g transform={`translate(${x}, ${y - 18})`}>
      <rect x={-28} y={-12} width={56} height={20} rx={10} fill="#0D1117" />
      <text
        x={0}
        y={2}
        textAnchor="middle"
        fill="white"
        fontSize={10}
        fontWeight={800}
      >
        R$ {value}
      </text>
    </g>
  );
};

export function SalesChart() {
  return (
    <div className="h-[220px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 28, right: 16, bottom: 0, left: -6 }}>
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
            domain={[0, 1000]}
            ticks={[0, 250, 500, 750, 1000]}
            width={48}
          />
          <Tooltip content={<CustomTooltip />} cursor={{ stroke: "#1A56DB", strokeWidth: 1, strokeDasharray: "3 3" }} />
          <ReferenceLine
            y={media}
            stroke="#1A56DB"
            strokeOpacity={0.5}
            strokeDasharray="6 4"
            strokeWidth={1.5}
            label={{
              value: `Média R$${media}`,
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
