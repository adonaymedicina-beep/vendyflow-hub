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
    <span
      style={{ height, lineHeight: `${height}px`, fontSize: height * 0.6 }}
      className={cn(
        "inline-flex items-center font-bold tracking-tight select-none",
        variant === "white" ? "text-white" : "text-foreground",
        className
      )}
    >
      Vendy360
    </span>
  );
}

export default Logo;
