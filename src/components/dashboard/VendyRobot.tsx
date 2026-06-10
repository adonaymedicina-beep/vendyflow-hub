export function VendyRobot() {
  return (
    <svg width="130" height="150" viewBox="0 0 130 150" xmlns="http://www.w3.org/2000/svg">
      {/* Antena */}
      <line x1="65" y1="6" x2="65" y2="18" stroke="#0A1F5C" strokeWidth="2" strokeLinecap="round" />
      <circle cx="65" cy="5" r="4" fill="#60A5FA" />

      {/* Sombra base */}
      <ellipse cx="65" cy="142" rx="36" ry="4" fill="rgba(10,31,92,0.12)" />

      {/* Braços */}
      <rect x="10" y="72" width="14" height="36" rx="7" fill="white" stroke="#E5E7EB" />
      <rect x="106" y="72" width="14" height="36" rx="7" fill="white" stroke="#E5E7EB" />

      {/* Corpo */}
      <rect x="26" y="62" width="78" height="72" rx="20" fill="white" stroke="#E5E7EB" />

      {/* Pernas */}
      <rect x="42" y="128" width="14" height="14" rx="6" fill="white" stroke="#E5E7EB" />
      <rect x="74" y="128" width="14" height="14" rx="6" fill="white" stroke="#E5E7EB" />

      {/* Painel peito */}
      <rect x="40" y="82" width="50" height="36" rx="10" fill="#EBF5FF" />
      <circle cx="65" cy="100" r="11" fill="#1A56DB" />
      <text x="65" y="105" textAnchor="middle" fill="white" fontSize="13" fontWeight="800">V</text>

      {/* Cabeça */}
      <rect x="22" y="18" width="86" height="54" rx="24" fill="#0A1F5C" />

      {/* Olhos */}
      <circle cx="50" cy="44" r="9" fill="white" />
      <circle cx="80" cy="44" r="9" fill="white" />
      <circle cx="50" cy="44" r="5" fill="#1A56DB" />
      <circle cx="80" cy="44" r="5" fill="#1A56DB" />
      <circle cx="50" cy="44" r="2" fill="#0A1F5C" />
      <circle cx="80" cy="44" r="2" fill="#0A1F5C" />
      <circle cx="52" cy="42" r="1.2" fill="white" />
      <circle cx="82" cy="42" r="1.2" fill="white" />

      {/* Bochechas */}
      <circle cx="36" cy="54" r="3" fill="#60A5FA" opacity="0.5" />
      <circle cx="94" cy="54" r="3" fill="#60A5FA" opacity="0.5" />

      {/* Sorriso */}
      <path d="M58 58 Q65 64 72 58" stroke="white" strokeWidth="2" fill="none" strokeLinecap="round" />
    </svg>
  );
}
