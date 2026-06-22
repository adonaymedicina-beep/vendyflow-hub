import { LineChart, Line, ResponsiveContainer } from "recharts";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface Props {
  icon: ReactNode;
  iconBg?: string;
  label: string;
  value: string;
  meta?: string;
  badge?: { text: string; tone: "green" | "blue" | "red" | "amber" };
  spark?: number[];
  sparkColor?: string;
  /**
   * Hierarquia visual:
   *  - "primary": KPI principal (Receita, Ticket Médio, Crédito) — maior, com sparkline
   *  - "secondary": KPI complementar (NPS, Fidelidade, Última Compra) — compacto, sem sparkline
   */
  variant?: "primary" | "secondary";
}

const toneMap = {
  green: "bg-emerald-50 text-emerald-700 border-emerald-100",
  blue: "bg-blue-50 text-blue-700 border-blue-100",
  red: "bg-red-50 text-red-700 border-red-100",
  amber: "bg-amber-50 text-amber-700 border-amber-100",
} as const;

export function KpiCard({
  icon,
  iconBg,
  label,
  value,
  meta,
  badge,
  spark,
  sparkColor = "#1A56DB",
  variant = "primary",
}: Props) {
  const data = (spark ?? []).map((v, i) => ({ i, v }));
  const isPrimary = variant === "primary";

  return (
    <div
      className={cn(
        "relative rounded-lg border border-border bg-card shadow-[0_1px_2px_rgba(15,23,42,0.04)]",
        isPrimary ? "p-5" : "p-4",
      )}
    >
      <div className="flex items-center gap-2 mb-3">
        <div
          className={cn(
            "flex items-center justify-center rounded-md",
            isPrimary ? "h-8 w-8" : "h-7 w-7",
          )}
          style={iconBg ? { background: iconBg } : undefined}
        >
          {icon}
        </div>
        <span className="text-xs font-medium text-muted-foreground">
          {label}
        </span>
      </div>

      <div
        className={cn(
          "tracking-tight text-foreground leading-none",
          isPrimary ? "text-3xl font-bold" : "text-xl font-semibold",
        )}
      >
        {value}
      </div>

      {meta && (
        <div className={cn("mt-2 text-muted-foreground", isPrimary ? "text-sm" : "text-xs")}>
          {meta}
        </div>
      )}

      {badge && (
        <div className="mt-3 inline-flex">
          <span
            className={cn(
              "text-[11px] font-medium rounded-md px-2 py-0.5 border",
              toneMap[badge.tone],
            )}
          >
            {badge.text}
          </span>
        </div>
      )}

      {isPrimary && spark && spark.length > 0 && (
        <div className="absolute bottom-4 right-4 h-10 w-24 pointer-events-none opacity-90">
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
      )}
    </div>
  );
}
