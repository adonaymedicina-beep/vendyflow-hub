/**
 * VENDY360-DOC — Card de KPI
 * Arquivo: src/components/dashboard/KpiCard.tsx
 *
 * Card padrão de indicador (ícone, valor, label) usado no dashboard.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import type { ReactNode } from "react";

interface Props {
  icon: ReactNode;
  iconBg?: string;
  label: string;
  value: string;
  meta: string;
  badge?: { text: string; tone: "green" | "blue" };
  spark?: number[];
  sparkColor?: string;
}

export function KpiCard({ icon, label, value, meta }: Props) {
  return (
    <div className="relative rounded-[12px] border border-[#E5E7EB] bg-white p-4">
      <div className="flex items-center gap-2 mb-3">
        <div
          className="h-7 w-7 rounded-[7px] flex items-center justify-center"
          style={{ background: "#EEF2FF" }}
        >
          <span style={{ color: "#4F3EF5" }}>{icon}</span>
        </div>
        <span className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
          {label}
        </span>
      </div>
      <div className="text-[26px] font-extrabold tracking-[-0.5px] text-[#0D1117] leading-none">
        {value}
      </div>
      <div className="mt-1.5 text-[11.5px] text-[#6B7280]">{meta}</div>
    </div>
  );
}
