"use client";
import { useEffect, type RefObject } from "react";
import { coverflowTransform, coverflowCss } from "./coverflow";

// Decorates direct children of `ref.current` with a 3D coverflow transform based
// on each child's distance from the container's horizontal center. Only active at
// the mobile breakpoint and when reduced-motion is off; otherwise it clears any
// inline styles it set so the CSS grid/fan layout takes over cleanly.
export function useCoverflow(
  ref: RefObject<HTMLElement | null>,
  opts: { enabled?: boolean } = {},
): void {
  const enabled = opts.enabled ?? true;
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const reducedMq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mobileMq = window.matchMedia("(max-width: 760px)");
    const kids = () => Array.from(root.children) as HTMLElement[];
    const active = () => enabled && !reducedMq.matches && mobileMq.matches;

    let raf = 0;
    const clear = () => {
      for (const el of kids()) {
        el.style.transform = "";
        el.style.removeProperty("--cf");
        el.style.opacity = "";
      }
    };
    const apply = () => {
      raf = 0;
      const rect = root.getBoundingClientRect();
      if (!rect.width) return;
      const center = rect.left + rect.width / 2;
      for (const el of kids()) {
        const r = el.getBoundingClientRect();
        if (!r.width) continue;
        const elCenter = r.left + r.width / 2;
        const distance = (elCenter - center) / r.width;
        const t = coverflowTransform(distance);
        el.style.transform = coverflowCss(t);
        el.style.opacity = String(t.opacity);
        el.style.setProperty("--cf", String(Math.max(0, 1 - Math.abs(distance))));
      }
    };
    const onScroll = () => {
      if (active() && !raf) raf = requestAnimationFrame(apply);
    };
    const sync = () => {
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
      if (active()) apply();
      else clear();
    };

    sync();
    root.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", sync);
    mobileMq.addEventListener("change", sync);
    reducedMq.addEventListener("change", sync);
    return () => {
      root.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", sync);
      mobileMq.removeEventListener("change", sync);
      reducedMq.removeEventListener("change", sync);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [ref, enabled]);
}
