import { create } from 'zustand';
import { persist } from 'zustand/middleware';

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
      setSelectedLojaId: (id) => set({ 
        selectedLojaId: id,
        isConsolidated: id === null 
      }),
      setIsConsolidated: (isConsolidated) => set({ 
        isConsolidated,
        selectedLojaId: isConsolidated ? null : undefined // will be set by the component
      }),
    }),
    {
      name: 'multi-loja-storage',
    }
  )
);
