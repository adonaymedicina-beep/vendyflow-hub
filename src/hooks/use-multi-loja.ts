/**
 * VENDY360-DOC — Hook useMultiLoja
 * Arquivo: src/hooks/use-multi-loja.ts
 *
 * Gerencia loja atualmente selecionada (multi-filial).
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import { create } from "zustand";
import { persist } from "zustand/middleware";

interface MultiLojaState {
  selectedLojaId: string | null; // null means 'Consolidado'
  setSelectedLojaId: (id: string | null) => void;
  isConsolidated: boolean;
  setIsConsolidated: (isConsolidated: boolean) => void;
}

export const useMultiLojaStore = create<MultiLojaState>()(
  persist(
    (set) => ({
      selectedLojaId: null,
      isConsolidated: true,
      setSelectedLojaId: (id: string | null) =>
        set({
          selectedLojaId: id,
          isConsolidated: id === null,
        }),
      setIsConsolidated: (isConsolidated: boolean) =>
        set({
          isConsolidated,
          selectedLojaId: isConsolidated ? null : undefined,
        }),
    }),
    {
      name: "multi-loja-storage",
    },
  ),
);
