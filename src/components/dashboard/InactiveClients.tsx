/**
 * VENDY360-DOC — Clientes Inativos
 * Arquivo: src/components/dashboard/InactiveClients.tsx
 *
 * Bloco que lista clientes sem compras recentes para reativação.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import { MessageCircle, Users } from "lucide-react";
import { Link } from "@tanstack/react-router";

const clientes = [
  { nome: "Juliana Ferreira", data: "12/04/2025" },
  { nome: "Mariana Santos", data: "15/04/2025" },
  { nome: "Camila Rodrigues", data: "18/04/2025" },
  { nome: "Fernanda Lima", data: "20/04/2025" },
  { nome: "Patrícia Alves", data: "22/04/2025" },
];

export function InactiveClients() {
  return (
    <div className="rounded-[14px] border border-[#E5E7EB] bg-white p-4 flex flex-col">
      <div className="text-[10px] font-bold uppercase tracking-wider text-[#6B7280] mb-3">
        Clientes inativos
      </div>

      <div className="flex items-center gap-2.5 mb-3">
        <div className="h-8 w-8 rounded-lg bg-[#EBF5FF] flex items-center justify-center">
          <Users className="h-4 w-4 text-[#1A56DB]" />
        </div>
        <div>
          <div className="text-[24px] font-extrabold text-[#0D1117] leading-none">18</div>
          <div className="text-[10.5px] text-[#6B7280] mt-0.5">há mais de 45 dias</div>
        </div>
      </div>

      <div className="flex-1">
        {clientes.map((c, i) => (
          <div
            key={i}
            className="flex items-center justify-between py-2 border-b border-[#F3F4F6] last:border-b-0"
          >
            <div className="min-w-0">
              <div className="text-[12px] font-bold text-[#0D1117] truncate">{c.nome}</div>
              <div className="text-[10px] text-[#6B7280]">Última compra: {c.data}</div>
            </div>
            <button className="h-6 w-6 rounded-md flex items-center justify-center text-[#1A56DB] hover:bg-[#EBF5FF]">
              <MessageCircle className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>

      <Link
        to="/app/crm"
        className="mt-3 text-center text-[11.5px] font-bold text-[#1A56DB] hover:underline"
      >
        Ver todos os clientes →
      </Link>
    </div>
  );
}
