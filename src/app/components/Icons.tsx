import { Medal } from "lucide-react";

// Place medal keeps the gold/silver/bronze meaning the emojis carried.
const PLACE_COLOR: Record<number, string> = { 1: "#E9C56B", 2: "#C9CED6", 3: "#CC8B53" };

export function PlaceMedal({ place, size = "1em" }: { place: number; size?: number | string }) {
  const color = PLACE_COLOR[place];
  if (!color) return <span>{`#${place}`}</span>;
  return <Medal size={size} color={color} strokeWidth={1.7} aria-hidden />;
}

// Moldova flag — vertical tricolor, replaces the 🇲🇩 emoji.
export function MdFlag({ size = 13 }: { size?: number }) {
  return (
    <svg
      width={Math.round(size * 1.5)}
      height={size}
      viewBox="0 0 18 12"
      aria-hidden
      style={{ borderRadius: 2, verticalAlign: "-0.15em", flex: "none" }}
    >
      <rect width="6" height="12" fill="#0046AE" />
      <rect x="6" width="6" height="12" fill="#FFD200" />
      <rect x="12" width="6" height="12" fill="#CC092F" />
    </svg>
  );
}
