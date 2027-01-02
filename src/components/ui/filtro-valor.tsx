import { Input } from "@/components/ui/input";

interface Props {
  min: string;
  max: string;
  onMin: (v: string) => void;
  onMax: (v: string) => void;
  /** classe do campo (altura/borda) para combinar com os outros filtros da tela */
  className?: string;
}

/** Dois campos "de R$ … até R$ …". Quem usa converte com faixaDeValor(). */
export function FiltroValorCampos({ min, max, onMin, onMax, className }: Props) {
  const cls = className ?? "h-10 rounded-lg bg-white";
  return (
    <div className="flex items-center gap-2">
      <Input
        value={min}
        onChange={(e) => onMin(e.target.value)}
        inputMode="decimal"
        placeholder="De R$"
        aria-label="Valor mínimo"
        data-testid="filtro-valor-min"
        className={`w-[104px] ${cls}`}
      />
      <span className="text-xs text-slate-400">até</span>
      <Input
        value={max}
        onChange={(e) => onMax(e.target.value)}
        inputMode="decimal"
        placeholder="Até R$"
        aria-label="Valor máximo"
        data-testid="filtro-valor-max"
        className={`w-[104px] ${cls}`}
      />
    </div>
  );
}
