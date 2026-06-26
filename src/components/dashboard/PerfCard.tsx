/**
 * VENDY360-DOC — Card de Performance
 * Arquivo: src/components/dashboard/PerfCard.tsx
 *
 * Card de desempenho com mini visualização.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import type { ReactNode } from "react";

interface Props {
  icon: ReactNode;
  title: string;
  meta: string;
  realizado: string;
  percent: number;
  falta: string;
}

export function PerfCard({ icon, title, meta, realizado, percent, falta }: Props) {
  const r = 28;
  const c = 2 * Math.PI * r;
  const off = c - (percent / 100) * c;

  return (
    <div
      className="rounded-[12px] p-3.5"
      style={{
        background: "rgba(255,255,255,0.09)",
        border: "1px solid rgba(255,255,255,0.12)",
      }}
    >
      <div className="flex items-center gap-2 mb-3">
        <div
          className="h-[22px] w-[22px] rounded-md flex items-center justify-center"
          style={{ background: "rgba(255,255,255,0.12)" }}
        >
          {icon}
        </div>
        <span className="text-[11px] font-bold text-white/80">{title}</span>
      </div>

      <div className="flex items-start justify-between gap-2">
        <div className="space-y-2">
          <div>
            <div className="text-[9.5px] text-white/55">Meta</div>
            <div className="text-[14px] font-bold text-white">{meta}</div>
          </div>
          <div>
            <div className="text-[9.5px] text-white/55">Realizado</div>
            <div className="text-[14px] font-bold text-white">{realizado}</div>
          </div>
        </div>
        <svg width="64" height="64" viewBox="0 0 64 64">
          <circle
            cx="32"
            cy="32"
            r={r}
            fill="none"
            stroke="rgba(255,255,255,0.2)"
            strokeWidth="6"
          />
          <circle
            cx="32"
            cy="32"
            r={r}
            fill="none"
            stroke="white"
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={off}
            transform="rotate(-90 32 32)"
          />
          <text
            x="32"
            y="36"
            textAnchor="middle"
            fill="white"
            fontSize="12"
            fontWeight="700"
          >
            {percent.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%
          </text>
        </svg>
      </div>

      <div className="mt-3 h-1 w-full rounded-full" style={{ background: "rgba(255,255,255,0.2)" }}>
        <div
          className="h-full rounded-full bg-white"
          style={{ width: `${percent}%` }}
        />
      </div>

      <div className="mt-3">
        <div className="text-[9.5px] text-white/55">Falta</div>
        <div className="text-[14px] font-bold text-white">{falta}</div>
      </div>
    </div>
  );
}
