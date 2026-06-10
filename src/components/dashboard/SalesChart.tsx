import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Area,
  ComposedChart,
  ReferenceLine,
  LabelList,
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

export function SalesChart() {
  return (
    <div className="h-[200px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 20, right: 12, bottom: 0, left: -10 }}>
          <defs>
            <linearGradient id="vGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1A56DB" stopOpacity={0.18} />
              <stop offset="100%" stopColor="#1A56DB" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#F3F4F6" vertical={false} />
          <XAxis
            dataKey="d"
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 11, fill: "#9CA3AF" }}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 11, fill: "#9CA3AF" }}
            tickFormatter={(v) => `R$${v}`}
            domain={[0, 1000]}
            ticks={[0, 200, 400, 600, 800, 1000]}
          />
          <Tooltip
            contentStyle={{
              background: "#0D1117",
              border: "1px solid #1A56DB",
              borderRadius: 8,
              color: "white",
            }}
            labelStyle={{ color: "white" }}
            formatter={(v: number) => [`R$ ${v}`, "Vendas"]}
          />
          <ReferenceLine
            y={media}
            stroke="rgba(26,86,219,0.5)"
            strokeDasharray="6 4"
            strokeWidth={1.5}
            label={{
              value: "Média: R$ 534",
              position: "insideTopLeft",
              fill: "#1A56DB",
              fontSize: 11,
              fontWeight: 700,
            }}
          />
          <Area type="monotone" dataKey="v" stroke="none" fill="url(#vGrad)" />
          <Line
            type="monotone"
            dataKey="v"
            stroke="#1A56DB"
            strokeWidth={2.5}
            dot={{ fill: "white", stroke: "#1A56DB", strokeWidth: 2.5, r: 5 }}
            activeDot={{ r: 6 }}
          >
            <LabelList
              dataKey="v"
              position="top"
              offset={10}
              formatter={(v: number) => `R$${v}`}
              style={{ fontSize: 10, fontWeight: 700, fill: "#0D1117" }}
            />
          </Line>
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
