import { LineChart, Line, ResponsiveContainer } from "recharts";
import type { ReactNode } from "react";

interface Props {
  icon: ReactNode;
  iconBg: string;
  label: string;
  value: string;
  meta: string;
  badge: { text: string; tone: "green" | "blue" };
  spark: number[];
  sparkColor: string;
}

export function KpiCard({ icon, iconBg, label, value, meta, badge, spark, sparkColor }: Props) {
  const data = spark.map((v, i) => ({ i, v }));
  const badgeCls =
    badge.tone === "green"
      ? "bg-[#DCFCE7] text-[#16A34A]"
      : "bg-[#EBF5FF] text-[#1A56DB]";

  return (
    <div className="relative rounded-[12px] border border-[#E5E7EB] bg-white p-4">
      <div className="flex items-center gap-2 mb-3">
        <div
          className="h-7 w-7 rounded-[7px] flex items-center justify-center"
          style={{ background: iconBg }}
        >
          {icon}
        </div>
        <span className="text-[10px] font-bold uppercase tracking-wider text-[#6B7280]">
          {label}
        </span>
      </div>
      <div className="text-[26px] font-extrabold tracking-[-0.5px] text-[#0D1117] leading-none">
        {value}
      </div>
      <div className="mt-1.5 text-[11.5px] text-[#6B7280]">{meta}</div>
      <div className="mt-2 inline-flex">
        <span className={`text-[10.5px] font-bold rounded-full px-2 py-0.5 ${badgeCls}`}>
          {badge.text}
        </span>
      </div>
      <div className="absolute bottom-3 right-3 h-9 w-20 pointer-events-none">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data}>
            <Line
              type="monotone"
              dataKey="v"
              stroke={sparkColor}
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
