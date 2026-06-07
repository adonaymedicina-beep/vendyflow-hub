import logoAsset from "@/assets/vendy360-logo.png.asset.json";
import { cn } from "@/lib/utils";

interface LogoProps {
  className?: string;
  height?: number;
  variant?: "default" | "white";
}

export function Logo({ className, height = 32, variant = "default" }: LogoProps) {
  return (
    <img
      src={logoAsset.url}
      alt="Vendy360"
      style={{ height }}
      className={cn(
        "w-auto object-contain select-none", 
        variant === "white" && "brightness-0 invert",
        className
      )}
      draggable={false}
    />
  );
}

export default Logo;
