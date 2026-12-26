/**
 * Espaço livre da linha das abas (à direita das abas, antes do sino).
 * Uma tela pode colocar algo ali (ex.: a busca de clientes) com <TopoSlotPortal>.
 * Só aparece no computador; no celular a tela mostra o conteúdo dentro da própria página.
 */
import * as React from "react";
import { createPortal } from "react-dom";

interface Ctx {
  slot: HTMLElement | null;
  setSlot: (el: HTMLElement | null) => void;
  ocupado: boolean;
  setOcupado: (v: boolean) => void;
}

const TopoSlotContext = React.createContext<Ctx | null>(null);

export function TopoSlotProvider({ children }: { children: React.ReactNode }) {
  const [slot, setSlot] = React.useState<HTMLElement | null>(null);
  const [ocupado, setOcupado] = React.useState(false);
  const value = React.useMemo(() => ({ slot, setSlot, ocupado, setOcupado }), [slot, ocupado]);
  return <TopoSlotContext.Provider value={value}>{children}</TopoSlotContext.Provider>;
}

/** O espaço em si. Sem conteúdo, não ocupa nada. */
export function TopoSlotHost() {
  const ctx = React.useContext(TopoSlotContext);
  if (!ctx) return null;
  return (
    <div
      ref={ctx.setSlot}
      data-testid="topo-slot"
      className={
        ctx.ocupado
          ? "hidden lg:flex shrink-0 items-end self-stretch border-b border-[#E4E7EC] pl-4 pb-1.5"
          : "hidden"
      }
    />
  );
}

/** Coloca o conteúdo no espaço livre da linha das abas (computador). */
export function TopoSlotPortal({ children }: { children: React.ReactNode }) {
  const ctx = React.useContext(TopoSlotContext);
  const setOcupado = ctx?.setOcupado;
  React.useEffect(() => {
    setOcupado?.(true);
    return () => setOcupado?.(false);
  }, [setOcupado]);
  if (!ctx?.slot) return null;
  return createPortal(children, ctx.slot);
}
