/**
 * VENDY360-DOC — Mascote Vendy
 * Arquivo: src/components/dashboard/VendyRobot.tsx
 */

export function VendyRobot({ size = 220 }: { size?: number }) {
  return (
    <div
      className="relative shrink-0 animate-[float_4s_ease-in-out_infinite]"
      style={{ width: size, height: size }}
    >
      <div
        aria-hidden
        className="absolute inset-0 rounded-full blur-2xl opacity-60"
        style={{
          background:
            "radial-gradient(circle, rgba(26,86,219,0.35) 0%, rgba(26,86,219,0) 70%)",
        }}
      />
      <svg viewBox="0 0 220 220" className="relative z-10 h-full w-full" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="110" cy="110" r="92" fill="#DBEAFE"/><rect x="54" y="72" width="112" height="88" rx="28" fill="#F8FAFC" stroke="#4F3EF5" strokeWidth="6"/><circle cx="84" cy="113" r="12" fill="#4F3EF5"/><circle cx="136" cy="113" r="12" fill="#4F3EF5"/><circle cx="88" cy="109" r="4" fill="#FFFFFF"/><circle cx="140" cy="109" r="4" fill="#FFFFFF"/><path d="M88 138C99.5 148 120.5 148 132 138" stroke="#0F172A" strokeWidth="7" strokeLinecap="round"/></svg>
      <style>{`
        @keyframes float {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-8px); }
        }
      `}</style>
    </div>
  );
}
