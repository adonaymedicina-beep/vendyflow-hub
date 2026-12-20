/**
 * VENDY360-DOC — Cards de Insight da Lu
 * Arquivo: src/components/lubot/LuInsightCards.tsx
 *
 * Renderiza os cards de insight no topo do chat da Lu.
 */

import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import * as Icons from "lucide-react";
import { X, Loader2 } from "lucide-react";
import { getInsightsLu, registrarEventoLu } from "@/lib/lubot/preferencias.functions";

const toneClasses: Record<string, string> = {
  info: "bg-blue-50 border-blue-200 text-blue-900",
  success: "bg-emerald-50 border-emerald-200 text-emerald-900",
  warning: "bg-amber-50 border-amber-200 text-amber-900",
  danger: "bg-rose-50 border-rose-200 text-rose-900",
  neutral: "bg-slate-50 border-slate-200 text-slate-900",
};

interface Props {
  lojaId: string | null;
  onAskLu: (pergunta: string) => void;
}

export function LuInsightCards({ lojaId, onAskLu }: Props) {
  const get = useServerFn(getInsightsLu);
  const reg = useServerFn(registrarEventoLu);
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["lu-insights", lojaId],
    queryFn: async () => (await get({ data: { loja_id: lojaId, limite: 3 } })) as any,
    staleTime: 60_000,
  });

  if (isLoading) {
    return (
      <div className="px-6 pt-4 pb-2 flex items-center gap-2 text-xs text-slate-400">
        <Loader2 className="w-3 h-3 animate-spin" /> Carregando insights…
      </div>
    );
  }

  const insights = (data?.insights || []) as any[];
  if (insights.length === 0) return null;

  return (
    <div className="px-6 pt-4 pb-1 space-y-2">
      <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
        ✨ A Lu preparou pra você
      </p>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {insights.map((ins) => {
          const Icon = (Icons as any)[ins.icone] || Icons.Sparkles;
          const tone = toneClasses[ins.tone] || toneClasses.neutral;
          return (
            <div
              key={ins.slug}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) {
                  e.preventDefault();
                  e.currentTarget.click();
                }
              }}
              onClick={() => {
                reg({
                  data: {
                    tipo: "card_clicado",
                    categoria: ins.categoria,
                    payload: { slug: ins.slug },
                  },
                }).catch(() => {});
                if (ins.cta_pergunta) onAskLu(ins.cta_pergunta);
              }}
              className={`relative cursor-pointer text-left p-3 rounded-xl border transition hover:shadow-md hover:-translate-y-0.5 ${tone}`}
            >
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  reg({
                    data: {
                      tipo: "card_dispensado",
                      categoria: ins.categoria,
                      payload: { slug: ins.slug },
                    },
                  })
                    .catch(() => {})
                    .finally(() => qc.invalidateQueries({ queryKey: ["lu-insights"] }));
                }}
                className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full hover:bg-black/10 flex items-center justify-center opacity-40 hover:opacity-100"
                aria-label="Não mostrar mais"
              >
                <X className="w-3 h-3" />
              </button>
              <div className="flex items-start gap-2">
                <Icon className="w-4 h-4 mt-0.5 shrink-0" />
                <div className="flex-1 min-w-0 pr-4">
                  <p className="text-[10px] font-bold uppercase tracking-wider opacity-70">
                    {ins.label}
                  </p>
                  <p className="text-sm font-bold mt-0.5 leading-tight">{ins.titulo}</p>
                  <p className="text-lg font-black leading-none mt-1">{ins.valor}</p>
                  {ins.descricao && <p className="text-[10px] opacity-70 mt-1">{ins.descricao}</p>}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
