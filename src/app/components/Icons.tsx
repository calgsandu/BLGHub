import { Medal } from "lucide-react";

// Place medal keeps the gold/silver/bronze meaning the emojis carried.
const PLACE_COLOR: Record<number, string> = { 1: "#E9C56B", 2: "#C9CED6", 3: "#CC8B53" };

export function PlaceMedal({ place, size = "1em" }: { place: number; size?: number | string }) {
  const color = PLACE_COLOR[place];
  if (!color) return <span>{`#${place}`}</span>;
  return <Medal size={size} color={color} strokeWidth={1.7} aria-hidden />;
}

