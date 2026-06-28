/**
 * VENDY360-DOC — Mascote Vendy
 * Arquivo: src/components/dashboard/VendyRobot.tsx
 *
 * Ilustração animada do robô Vendy.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

export function VendyRobot({ size = 220 }: { size?: number }) {
  return (
    <div
      role="img"
      aria-label="Vendy IA"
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
      <svg
        viewBox="0 0 220 220"
        className="relative z-10 h-full w-full drop-shadow-[0_18px_30px_rgba(26,86,219,0.35)]"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <circle cx="110" cy="110" r="92" fill="url(#vendyRobotBase)" />
        <circle cx="110" cy="110" r="78" fill="rgba(255,255,255,0.92)" />
        <rect x="54" y="72" width="112" height="88" rx="28" fill="#F8FAFC" stroke="#1A56DB" strokeWidth="6" />
        <path d="M82 66C82 51.64 93.64 40 108 40H112C126.36 40 138 51.64 138 66" stroke="#1A56DB" strokeWidth="8" strokeLinecap="round" />
        <circle cx="84" cy="113" r="12" fill="#1A56DB" />
        <circle cx="136" cy="113" r="12" fill="#1A56DB" />
        <circle cx="88" cy="109" r="4" fill="#FFFFFF" />
        <circle cx="140" cy="109" r="4" fill="#FFFFFF" />
        <path d="M88 138C99.5 148 120.5 148 132 138" stroke="#0F172A" strokeWidth="7" strokeLinecap="round" />
        <path d="M50 114H34C26.27 114 20 120.27 20 128V130" stroke="#1A56DB" strokeWidth="8" strokeLinecap="round" />
        <path d="M170 114H186C193.73 114 200 120.27 200 128V130" stroke="#1A56DB" strokeWidth="8" strokeLinecap="round" />
        <circle cx="34" cy="139" r="12" fill="#22C55E" />
        <circle cx="186" cy="139" r="12" fill="#22C55E" />
        <rect x="74" y="158" width="72" height="18" rx="9" fill="#1A56DB" opacity="0.14" />
        <path d="M91 167H129" stroke="#1A56DB" strokeWidth="5" strokeLinecap="round" />
        <circle cx="110" cy="32" r="9" fill="#22C55E" />
        <defs>
          <radialGradient id="vendyRobotBase" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(78 58) rotate(55) scale(162)">
            <stop stopColor="#DBEAFE" />
            <stop offset="0.58" stopColor="#93C5FD" />
            <stop offset="1" stopColor="#1A56DB" />
          </radialGradient>
        </defs>
      </svg>
      <style>{`
        @keyframes float {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-8px); }
        }
      `}</style>
    </div>
  );
}
