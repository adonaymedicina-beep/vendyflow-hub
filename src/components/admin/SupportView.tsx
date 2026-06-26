/**
 * VENDY360-DOC — View do Painel Admin — SupportView
 * Arquivo: src/components/admin/SupportView.tsx
 *
 * Visão do super admin (acessível apenas via /admin).
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import { SupportChat } from "@/components/support/SupportChat";

export const SupportView = () => {
  return (
    <div className="h-[calc(100vh-8rem)] flex flex-col">
      <div className="mb-6">
        <h1 className="text-3xl font-black text-slate-900">Chamados de Suporte</h1>
        <p className="text-sm font-bold text-slate-400 mt-1">
          Atenda aos lojistas em tempo real.
        </p>
      </div>
      <div className="flex-1 min-h-0">
        <SupportChat role="admin" />
      </div>
    </div>
  );
};
