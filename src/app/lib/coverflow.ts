export type CoverflowTransform = {
  scale: number;
  rotate: number;
  translateX: number;
  translateY: number;
  translateZ: number;
  opacity: number;
};

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

// Cards lay out at full width (clean scroll-snap slots); the visual overlap of the
// fan comes from pulling neighbours toward centre with translateX, not from negative
// margins (which corrupt snap geometry). 120 = layout step 224 → ~104 visual step.
const PULL = 120;

// distance: signed, in card-steps (0 centered, ±1 = one card away).
// Geometry mirrors the desktop fan: centered card upright/forward, neighbours
// tilt in-plane (2D rotate), drop on Y in an arc, pull inward, recede + dim.
export function coverflowTransform(distance: number): CoverflowTransform {
  const a = Math.abs(distance);
  const sign = distance === 0 ? 0 : distance > 0 ? 1 : -1;
  return {
    scale: clamp(1 - a * 0.11, 0.7, 1),
    rotate: sign * clamp(a * 7, 0, 22),
    translateX: -distance * PULL,
    translateY: clamp(a * a * 13, 0, 100),
    translateZ: -clamp(a * 55, 0, 180),
    opacity: clamp(1 - a * 0.32, 0.36, 1),
  };
}

export function coverflowCss(t: CoverflowTransform): string {
  return `translateX(${t.translateX}px) translateY(${t.translateY}px) translateZ(${t.translateZ}px) rotate(${t.rotate}deg) scale(${t.scale})`;
}

// Proximity-based stacking so the centered card sits on top of the fan.
export function coverflowZ(distance: number): number {
  return Math.round((1 - Math.min(1, Math.abs(distance))) * 100);
}
