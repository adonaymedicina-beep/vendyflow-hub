/**
 * VENDY360-DOC — Lista de Ações Inteligentes
 * Arquivo: src/components/dashboard/ActionsList.tsx
 *
 * Sugestões acionáveis geradas a partir de regras de negócio (estoque, recompra).
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */
import { Link } from "@tanstack/react-router";


interface Item {
  emoji: string;
  bg: string;
  title: string;
  desc: string;
  link: string;
}

const items: Item[] = [
  {
    emoji: "👥",
    bg: "#FFF7ED",
    title: "18 clientes sem comprar",
    desc: "há mais de 45 dias",
    link: "Criar campanha →",
  },
  {
    emoji: "📦",
    bg: "#FEF2F2",
    title: "7 produtos em ruptura",
    desc: "Estoque abaixo do mínimo",
    link: "Comprar agora →",
  },
  {
    emoji: "🎯",
    bg: "#EFF6FF",
    title: "Meta semanal abaixo",
    desc: "Você está 12% abaixo da meta",
    link: "Ver plano de ação →",
  },
];

export function ActionsList() {
  return (
    <div className="rounded-[14px] border border-[#E5E7EB] bg-white p-4 flex flex-col">
      <div className="text-[10px] font-bold uppercase tracking-wider text-[#6B7280] mb-3">
        Ações necessárias
      </div>
      <div className="flex flex-col gap-3 flex-1">
        {items.map((it, i) => (
          <div key={i} className="flex items-start gap-2.5">
            <div
              className="h-8 w-8 rounded-lg flex items-center justify-center text-[14px] shrink-0"
              style={{ background: it.bg }}
            >
              {it.emoji}
            </div>
            <div className="min-w-0">
              <div className="text-[12px] font-bold text-[#0D1117]">{it.title}</div>
              <div className="text-[10.5px] text-[#6B7280]">{it.desc}</div>
              <Link to="/app/crm" className="text-[11px] font-bold text-[#1A56DB] hover:underline">
                {it.link}
              </Link>
            </div>
          </div>
        ))}
      </div>
      <Link
        to="/app/crm"
        className="mt-3 text-center text-[11.5px] font-bold text-[#1A56DB] hover:underline"
      >
        Ver todas as ações →
      </Link>
    </div>
  );
}
