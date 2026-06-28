/**
 * VENDY360-DOC — Logo Vendy360
 * Arquivo: src/components/Logo.tsx
 *
 * Componente reutilizável que renderiza a marca em diferentes tamanhos.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import { cn } from "@/lib/utils";

interface LogoProps {
  className?: string;
  height?: number;
  variant?: "default" | "white";
}

export function Logo({ className, height = 32, variant = "default" }: LogoProps) {
  const visualHeight = Math.max(20, Math.min(height, 64));
  const markSize = Math.round(visualHeight * 0.72);
  const fontSize = Math.round(visualHeight * 0.38);

  return (
    <span
      role="img"
      aria-label="Vendy360"
      style={{ height: visualHeight }}
      className={cn(
        "inline-flex w-auto max-w-full select-none items-center gap-2 whitespace-nowrap align-middle",
        variant === "white" ? "text-white" : "text-slate-950 dark:text-white",
        className
      )}
    >
      <span
        aria-hidden="true"
        style={{ width: markSize, height: markSize, borderRadius: Math.max(8, Math.round(markSize * 0.26)) }}
        className={cn(
          "grid shrink-0 place-items-center shadow-sm",
          variant === "white" ? "bg-white text-primary" : "bg-primary text-primary-foreground"
        )}
      >
        <span style={{ fontSize: Math.round(markSize * 0.52), lineHeight: 1 }} className="font-extrabold tracking-normal">
          V
        </span>
      </span>
      <span
        aria-hidden="true"
        style={{ fontSize, lineHeight: `${visualHeight}px` }}
        className="font-extrabold tracking-normal"
      >
        Vendy<span className={variant === "white" ? "text-white" : "text-primary"}>360</span>
      </span>
    </span>
  );
}

export default Logo;
