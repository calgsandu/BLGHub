export type CoverflowTransform = {
  scale: number;
  rotateY: number;
  translateZ: number;
  opacity: number;
};

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

// distance: signed, normalized (0 centered, ±1 ≈ one card away).
export function coverflowTransform(distance: number): CoverflowTransform {
  const a = Math.abs(distance);
  const sign = distance === 0 ? 0 : distance > 0 ? 1 : -1;
  return {
    scale: clamp(1 - a * 0.16, 0.6, 1),
    rotateY: -sign * clamp(a * 38, 0, 52),
    translateZ: -clamp(a * 90, 0, 220),
    opacity: clamp(1 - a * 0.42, 0.25, 1),
  };
}

export function coverflowCss(t: CoverflowTransform): string {
  return `translateZ(${t.translateZ}px) rotateY(${t.rotateY}deg) scale(${t.scale})`;
}
