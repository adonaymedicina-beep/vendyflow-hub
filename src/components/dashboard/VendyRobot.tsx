import robotImg from "@/assets/vendy-robot.png";

export function VendyRobot({ size = 220 }: { size?: number }) {
  return (
    <div
      className="relative shrink-0 animate-[float_4s_ease-in-out_infinite]"
      style={{ width: size, height: size }}
    >
      {/* Halo glow */}
      <div
        aria-hidden
        className="absolute inset-0 rounded-full blur-2xl opacity-60"
        style={{
          background:
            "radial-gradient(circle, rgba(26,86,219,0.35) 0%, rgba(26,86,219,0) 70%)",
        }}
      />
      <img
        src={robotImg}
        alt="Vendy IA"
        width={size}
        height={size}
        loading="lazy"
        className="relative z-10 w-full h-full object-contain drop-shadow-[0_18px_30px_rgba(26,86,219,0.35)]"
      />
      <style>{`
        @keyframes float {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-8px); }
        }
      `}</style>
    </div>
  );
}
