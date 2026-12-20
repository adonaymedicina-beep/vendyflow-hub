/**
 * Peças de layout do Vendy360 2.0 (iguais ao protótipo): cabeçalho de página,
 * faixa de números, cartão, pílula de situação e tabela em grade.
 */
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function PageHeader({
  title,
  sub,
  actions,
}: {
  title: string;
  sub?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-[28px] leading-9 font-semibold tracking-tight text-[#101828]">
          {title}
        </h1>
        {sub && <p className="text-sm text-[#475467]">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

export function StatStrip({ items }: { items: [string, string, string?][] }) {
  return (
    <section
      className={cn(
        "grid grid-cols-2 gap-px bg-[#E4E7EC] border border-[#E4E7EC] rounded-xl overflow-hidden",
        items.length >= 4 ? "lg:grid-cols-4" : items.length === 3 ? "lg:grid-cols-3" : "",
      )}
    >
      {items.map(([l, v, sub]) => (
        <div key={l} className="bg-white px-4 py-3.5 flex flex-col gap-0.5 min-w-0">
          <span className="text-[13px] text-[#475467]">{l}</span>
          <span className="text-[20px] leading-7 font-semibold tracking-tight tabular-nums truncate">
            {v}
          </span>
          {sub && <span className="text-xs text-[#667085]">{sub}</span>}
        </div>
      ))}
    </section>
  );
}

export function V2Card({
  title,
  right,
  children,
  className,
}: {
  title?: string;
  right?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("rounded-xl border border-[#E4E7EC] bg-white p-5", className)}>
      {(title || right) && (
        <div className="flex items-center justify-between gap-3 mb-3">
          {title && <h2 className="text-base font-semibold">{title}</h2>}
          {right && <div className="text-sm text-[#667085]">{right}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

const PILLS = {
  gray: "bg-[#F2F4F7] text-[#344054]",
  blue: "bg-[#EEF3FF] text-[#1A44B4]",
  amber: "bg-amber-50 text-amber-800",
  green: "bg-emerald-50 text-emerald-700",
  red: "bg-red-50 text-red-700",
  violet: "bg-violet-50 text-violet-700",
} as const;
export type PillTone = keyof typeof PILLS;

export function Pill({ tone = "gray", children }: { tone?: PillTone; children: ReactNode }) {
  return (
    <span
      className={cn(
        "inline-block px-2 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap",
        PILLS[tone],
      )}
    >
      {children}
    </span>
  );
}

/** Tabela em grade: cols = [título, largura CSS]. */
export function GridTable({
  cols,
  rows,
  empty = "Nada por aqui ainda.",
  onRow,
}: {
  cols: [string, string][];
  rows: { key: string; cells: ReactNode[] }[];
  empty?: string;
  onRow?: (key: string) => void;
}) {
  const tpl = cols.map((c) => c[1]).join(" ");
  return (
    <div className="overflow-x-auto">
      <div className="min-w-[560px]">
        <div
          className="grid gap-3 py-2 border-b border-[#E4E7EC] text-xs font-medium text-[#667085]"
          style={{ gridTemplateColumns: tpl }}
        >
          {cols.map(([t]) => (
            <span key={t || Math.random()}>{t}</span>
          ))}
        </div>
        {rows.length === 0 ? (
          <p className="sticky left-0 max-w-[calc(100vw-5rem)] py-8 text-sm text-[#667085] sm:max-w-none sm:text-center">
            {empty}
          </p>
        ) : (
          rows.map((r) => (
            <div
              key={r.key}
              onClick={onRow ? () => onRow(r.key) : undefined}
              className={cn(
                "grid gap-3 py-3 border-b border-[#EAECF0] last:border-0 items-center text-sm",
                onRow && "cursor-pointer hover:bg-[#F9FAFB]",
              )}
              style={{ gridTemplateColumns: tpl }}
            >
              {r.cells.map((c, i) => (
                <div key={i} className="min-w-0 truncate">
                  {c}
                </div>
              ))}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
