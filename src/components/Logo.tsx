/**
 * VENDY360-DOC — Logo Vendy360
 * Arquivo: src/components/Logo.tsx
 */

import { cn } from "@/lib/utils";

interface LogoProps {
  className?: string;
  height?: number;
  variant?: "default" | "white";
}

export function Logo({ className, height = 32, variant = "default" }: LogoProps) {
  return (
    <div
      role="img"
      aria-label="Vendy360"
      style={{ height, fontSize: Math.max(16, Math.round(height * 0.34)) }}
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
