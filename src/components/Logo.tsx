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
  const fontSize = Math.max(16, Math.round(height * 0.34));
  return (
    <div
      role="img"
      aria-label="Vendy360"
      style={{ height, fontSize }}
      className={cn(
        "inline-flex w-auto select-none items-center font-semibold leading-none tracking-normal",
        variant === "white" ? "text-white" : "text-slate-950",
        className
      )}
    >
      <span>Vendy</span>
      <span className={variant === "white" ? "text-white/80" : "text-[#4F3EF5]"}>360</span>
    </div>
  );
}

export default Logo;
