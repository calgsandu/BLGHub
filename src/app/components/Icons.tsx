import { Medal } from "lucide-react";

// Place medal keeps the gold/silver/bronze meaning the emojis carried.
const PLACE_COLOR: Record<number, string> = { 1: "#E9C56B", 2: "#C9CED6", 3: "#CC8B53" };

export function PlaceMedal({ place, size = "1em" }: { place: number; size?: number | string }) {
  const color = PLACE_COLOR[place];
  if (!color) return <span>{`#${place}`}</span>;
  return <Medal size={size} color={color} strokeWidth={1.7} aria-hidden />;
}

// Moldova flag — the coat of arms stays visible even at the compact UI size.
export function MdFlag({ size = 13 }: { size?: number }) {
  return (
    <svg
      width={Math.round(size * 1.5)}
      height={size}
      viewBox="0 0 24 16"
      aria-hidden
      data-country="MD"
      style={{ borderRadius: 2, verticalAlign: "-0.15em", flex: "none" }}
    >
      <rect width="8" height="16" fill="#0046AE" />
      <rect x="8" width="8" height="16" fill="#FFD200" />
      <rect x="16" width="8" height="16" fill="#CC092F" />
      {/* Compact coat of arms: the dark outline and red/blue shield distinguish MD from RO. */}
      <g transform="translate(12 8)" data-coat-of-arms="moldova" stroke="#5B3211" strokeLinejoin="round">
        <path
          d="M0 -6 C-1.7 -6 -2.7 -4.7 -3.2 -3.8 C-5.2 -4.5 -6.1 -3.3 -5.8 -2.2 C-4.5 -2.6 -3.4 -2.2 -2.6 -1.2 C-4.3 -1.1 -5.2 0 -4.7 0.9 C-3.5 0.4 -2.4 0.5 -1.3 1.3 L0 0.4 L1.3 1.3 C2.4 0.5 3.5 0.4 4.7 0.9 C5.2 0 4.3 -1.1 2.6 -1.2 C3.4 -2.2 4.5 -2.6 5.8 -2.2 C6.1 -3.3 5.2 -4.5 3.2 -3.8 C2.7 -4.7 1.7 -6 0 -6 Z"
          fill="#FFD34E"
          strokeWidth="0.7"
        />
        <path d="M-2.7 -2.5 H2.7 V2.5 H-2.7 Z" fill="#CC092F" strokeWidth="0.6" />
        <path d="M-2.7 0 H2.7 V2.5 H-2.7 Z" fill="#0046AE" stroke="none" />
        <path d="M0 -2.1 V-0.9 M-0.7 -1.5 H0.7" stroke="#FFD34E" strokeWidth="0.45" />
      </g>
    </svg>
  );
}
