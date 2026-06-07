import logoAsset from "@/assets/vendy360-logo.png.asset.json";
import { cn } from "@/lib/utils";

interface LogoProps {
  className?: string;
  height?: number;
  variant?: "default" | "white";
}

export function Logo({ className, height = 32 }: LogoProps) {
  return (
    <img
      src={logoAsset.url}
      alt="Vendy360"
      style={{ height }}
      className={cn("w-auto object-contain select-none", className)}
      draggable={false}
    />
  );
}

export default Logo;
