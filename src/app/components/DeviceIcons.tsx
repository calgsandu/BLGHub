export function IconController({ size = 120 }: { size?: number }) {
  return (
    <svg width={size} height={size * 0.78} viewBox="0 0 120 94" fill="none" aria-hidden>
      <defs>
        <linearGradient id="ctrlBody" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#3A1880" />
          <stop offset="55%" stopColor="#2A0E60" />
          <stop offset="100%" stopColor="#15053A" />
        </linearGradient>
        <linearGradient id="ctrlShine" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#8470AC" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#8470AC" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="ctrlA" cx="0.5" cy="0.3" r="0.7">
          <stop offset="0%" stopColor="#FF6A8B" />
          <stop offset="60%" stopColor="#E2495E" />
          <stop offset="100%" stopColor="#B11436" />
        </radialGradient>
        <radialGradient id="ctrlB" cx="0.5" cy="0.3" r="0.7">
          <stop offset="0%" stopColor="#FFE489" />
          <stop offset="60%" stopColor="#C9A24B" />
          <stop offset="100%" stopColor="#A86F00" />
        </radialGradient>
        <radialGradient id="ctrlC" cx="0.5" cy="0.3" r="0.7">
          <stop offset="0%" stopColor="#52FFD2" />
          <stop offset="60%" stopColor="#5FA98C" />
          <stop offset="100%" stopColor="#0A7C5B" />
        </radialGradient>
      </defs>
      <path
        d="M30 22 H90 C108 22 118 38 118 54 C118 76 110 88 96 88 C86 88 80 80 74 72 H46 C40 80 34 88 24 88 C10 88 2 76 2 54 C2 38 12 22 30 22 Z"
        fill="url(#ctrlBody)"
        stroke="#6B5797"
        strokeOpacity="0.35"
        strokeWidth="1.5"
      />
      <path
        d="M30 22 H90 C108 22 118 38 118 54 C118 76 110 88 96 88 C86 88 80 80 74 72 H46 C40 80 34 88 24 88 C10 88 2 76 2 54 C2 38 12 22 30 22 Z"
        fill="url(#ctrlShine)"
        opacity="0.4"
      />
      <rect x="20" y="42" width="16" height="4" rx="2" fill="#fff" />
      <rect x="26" y="36" width="4" height="16" rx="2" fill="#fff" />
      <circle cx="86" cy="44" r="5" fill="url(#ctrlA)" />
      <circle cx="98" cy="56" r="5" fill="url(#ctrlB)" />
      <circle cx="74" cy="56" r="5" fill="url(#ctrlC)" />
      <circle cx="86" cy="68" r="5" fill="#6B5797" />
      <ellipse cx="40" cy="36" rx="22" ry="6" fill="#fff" opacity="0.10" />
    </svg>
  );
}

export function IconPhone({ size = 64 }: { size?: number }) {
  return (
    <svg width={size} height={size * 1.7} viewBox="0 0 64 108" fill="none" aria-hidden>
      <defs>
        <linearGradient id="phoneBody" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1F1F26" />
          <stop offset="100%" stopColor="#0A0A0B" />
        </linearGradient>
        <linearGradient id="phoneScreen" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#8470AC" />
          <stop offset="50%" stopColor="#3A2F4F" />
          <stop offset="100%" stopColor="#2A0A60" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="60" height="104" rx="14" fill="url(#phoneBody)" stroke="#3A3A45" strokeWidth="1.5" />
      <rect x="8" y="10" width="48" height="84" rx="6" fill="url(#phoneScreen)" />
      <circle cx="32" cy="100" r="2.5" fill="#3A3A45" />
      <rect x="24" y="6" width="16" height="3" rx="1.5" fill="#3A3A45" />
      <rect x="14" y="20" width="36" height="3" rx="1.5" fill="#fff" opacity="0.7" />
      <rect x="14" y="28" width="24" height="3" rx="1.5" fill="#fff" opacity="0.4" />
      <rect x="14" y="38" width="36" height="20" rx="4" fill="#fff" opacity="0.15" />
      <circle cx="32" cy="76" r="10" fill="#C9A24B" />
      <path d="M28 76 L31 79 L36 73" stroke="#0A0A0B" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}

export function IconPC({ size = 130 }: { size?: number }) {
  return (
    <svg width={size} height={size * 0.85} viewBox="0 0 130 110" fill="none" aria-hidden>
      <defs>
        <linearGradient id="pcCase" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#26262D" />
          <stop offset="100%" stopColor="#0F0F12" />
        </linearGradient>
        <linearGradient id="pcScreen" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#6B5797" />
          <stop offset="50%" stopColor="#3A2F4F" />
          <stop offset="100%" stopColor="#2A0A60" />
        </linearGradient>
      </defs>
      <rect x="6" y="6" width="118" height="72" rx="6" fill="url(#pcCase)" stroke="#3A3A45" strokeWidth="1.5" />
      <rect x="14" y="14" width="102" height="56" rx="2" fill="url(#pcScreen)" />
      <rect x="22" y="22" width="30" height="3" rx="1.5" fill="#C9A24B" opacity="0.95" />
      <rect x="22" y="30" width="60" height="3" rx="1.5" fill="#fff" opacity="0.65" />
      <rect x="22" y="38" width="45" height="3" rx="1.5" fill="#fff" opacity="0.5" />
      <rect x="22" y="50" width="22" height="14" rx="3" fill="#5FA98C" />
      <path d="M28 56 L31 59 L38 53" stroke="#0A2A1F" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <rect x="50" y="50" width="40" height="14" rx="3" fill="#E2495E" />
      <circle cx="56" cy="57" r="2" fill="#fff" />
      <line x1="62" y1="57" x2="84" y2="57" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
      <rect x="50" y="78" width="30" height="6" rx="2" fill="#3A3A45" />
      <rect x="26" y="84" width="78" height="6" rx="3" fill="#3A3A45" />
      <circle cx="110" cy="22" r="3" fill="#5FA98C" />
      <circle cx="110" cy="22" r="3" fill="#5FA98C" opacity="0.4">
        <animate attributeName="r" values="3;6;3" dur="2.2s" repeatCount="indefinite" />
      </circle>
    </svg>
  );
}

export function IconTrophy({ size = 90 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 90 90" fill="none" aria-hidden>
      <defs>
        <linearGradient id="trCup" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFE489" />
          <stop offset="40%" stopColor="#C9A24B" />
          <stop offset="100%" stopColor="#A86F00" />
        </linearGradient>
        <linearGradient id="trBase" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#C9982A" />
          <stop offset="100%" stopColor="#5B3A0E" />
        </linearGradient>
      </defs>
      <path
        d="M22 14 H68 V32 C68 46 58 56 45 56 C32 56 22 46 22 32 Z"
        fill="url(#trCup)"
      />
      <path d="M22 18 C12 18 10 22 10 28 C10 36 18 40 22 40" stroke="url(#trCup)" strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d="M68 18 C78 18 80 22 80 28 C80 36 72 40 68 40" stroke="url(#trCup)" strokeWidth="5" fill="none" strokeLinecap="round" />
      <ellipse cx="45" cy="14" rx="23" ry="4" fill="#FFE489" />
      <rect x="40" y="56" width="10" height="12" fill="url(#trBase)" />
      <rect x="28" y="68" width="34" height="8" rx="2" fill="url(#trBase)" />
      <text x="45" y="38" textAnchor="middle" fontFamily="var(--font-display), Anton, Impact, sans-serif" fontSize="20" fill="#5B3A0E" fontWeight="700">1</text>
      <ellipse cx="34" cy="22" rx="6" ry="2" fill="#fff" opacity="0.5" />
    </svg>
  );
}

export function IconHeadset({ size = 100 }: { size?: number }) {
  return (
    <svg width={size} height={size * 0.9} viewBox="0 0 100 90" fill="none" aria-hidden>
      <defs>
        <linearGradient id="hdBand" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#8470AC" />
          <stop offset="100%" stopColor="#3A2F4F" />
        </linearGradient>
        <radialGradient id="hdCup" cx="0.4" cy="0.3" r="0.8">
          <stop offset="0%" stopColor="#FF6A8B" />
          <stop offset="60%" stopColor="#E2495E" />
          <stop offset="100%" stopColor="#7A0E22" />
        </radialGradient>
      </defs>
      <path
        d="M14 50 C14 26 30 10 50 10 C70 10 86 26 86 50"
        stroke="url(#hdBand)"
        strokeWidth="9"
        strokeLinecap="round"
        fill="none"
      />
      <rect x="6" y="46" width="22" height="32" rx="9" fill="url(#hdCup)" />
      <rect x="72" y="46" width="22" height="32" rx="9" fill="url(#hdCup)" />
      <rect x="10" y="50" width="6" height="20" rx="3" fill="#fff" opacity="0.2" />
      <path d="M28 64 Q40 80 50 80" stroke="#5FA98C" strokeWidth="4" fill="none" strokeLinecap="round" />
      <circle cx="50" cy="80" r="5" fill="#5FA98C" />
    </svg>
  );
}

export function IconBolt({ size = 60 }: { size?: number }) {
  return (
    <svg width={size} height={size * 1.4} viewBox="0 0 60 84" fill="none" aria-hidden>
      <defs>
        <linearGradient id="boltG" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFE489" />
          <stop offset="50%" stopColor="#C9A24B" />
          <stop offset="100%" stopColor="#FF7A1F" />
        </linearGradient>
      </defs>
      <path
        d="M38 4 L8 46 H26 L22 80 L52 36 H34 Z"
        fill="url(#boltG)"
        stroke="#A86F00"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M14 44 L22 36 L24 44" stroke="#fff" strokeWidth="1.5" opacity="0.5" fill="none" />
    </svg>
  );
}
