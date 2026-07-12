/**
 * VENDY360-DOC — Logo Vendy360
 * Arquivo: src/components/Logo.tsx
 *
 * Logo oficial servida como arquivo estático em /public para funcionar
 * em domínios publicados (custom domain). NÃO trocar a imagem.
 */

import { cn } from "@/lib/utils";

interface LogoProps {
  className?: string;
  height?: number;
  variant?: "default" | "white";
}

export function Logo({ className, height = 32, variant = "default" }: LogoProps) {
  return (
    <img
      src="/vendy360-logo.png"
      alt="Vendy360"
      style={{ height }}
      className={cn(
        "w-auto object-contain select-none",
        variant === "white" && "brightness-0 invert",
        className,
      )}
      draggable={false}
    />
  );
}

export default Logo;
