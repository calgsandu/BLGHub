"use client";
import { useEffect, type RefObject } from "react";
import { coverflowTransform, coverflowCss, coverflowZ } from "./coverflow";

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
        el.style.zIndex = "";
      }
    };
    const apply = () => {
      raf = 0;
      const kidsArr = kids();
      if (!kidsArr.length || !root.clientWidth) return;
      // Distance from LAYOUT positions (offsetLeft), not visual rects: the fan's
      // in-plane rotate shifts a card's painted centre, so reading getBoundingClientRect
      // here would feed back into itself. offsetLeft is pre-transform and stable.
      const step =
        kidsArr.length > 1
          ? kidsArr[1].offsetLeft - kidsArr[0].offsetLeft
          : kidsArr[0].offsetWidth;
      if (!step) return;
      const center = root.scrollLeft + root.clientWidth / 2;
      for (const el of kidsArr) {
        const elCenter = el.offsetLeft + el.offsetWidth / 2;
        const distance = (elCenter - center) / step;
        const t = coverflowTransform(distance);
        el.style.transform = coverflowCss(t);
        el.style.opacity = String(t.opacity);
        el.style.zIndex = String(coverflowZ(distance));
        el.style.setProperty("--cf", String(Math.max(0, 1 - Math.abs(distance))));
      }
    };
    const onScroll = () => {
      if (active() && !raf) raf = requestAnimationFrame(apply);
    };

    // Touch devices scroll the track natively. A mouse cannot, so add drag-to-scroll
    // and translate a vertical wheel into horizontal movement (releasing at the edges
    // so the page can still scroll past the carousel).
    const maxScroll = () => root.scrollWidth - root.clientWidth;
    const onWheel = (e: WheelEvent) => {
      if (!active()) return;
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return; // already horizontal
      const atStart = root.scrollLeft <= 0 && e.deltaY < 0;
      const atEnd = root.scrollLeft >= maxScroll() && e.deltaY > 0;
      if (atStart || atEnd) return;
      e.preventDefault();
      root.scrollLeft = Math.max(0, Math.min(maxScroll(), root.scrollLeft + e.deltaY));
    };
    let dragging = false;
    let startX = 0;
    let startScroll = 0;
    const onPointerDown = (e: PointerEvent) => {
      if (!active() || e.pointerType !== "mouse") return;
      dragging = true;
      startX = e.clientX;
      startScroll = root.scrollLeft;
      root.style.cursor = "grabbing";
      root.setPointerCapture?.(e.pointerId);
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      root.scrollLeft = startScroll - (e.clientX - startX);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      root.style.cursor = "";
      root.releasePointerCapture?.(e.pointerId);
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
    // Open on the middle card so the fan is symmetric, mirroring the desktop arc.
    // Defer past paint and retry: in the effect tick the flex track is often not
    // scrollable yet (scrollWidth === clientWidth), so a direct scrollLeft assignment
    // clamps to 0 — leaving the FIRST card centred and only right-side cards visible.
    let centerRaf = 0;
    let centerTries = 0;
    const centerOnMid = () => {
      if (!active()) return true;
      const k = kids();
      const mid = k[Math.floor(k.length / 2)];
      if (!mid) return true;
      if (root.scrollWidth <= root.clientWidth) return false; // not scrollable yet
      root.scrollLeft = mid.offsetLeft + mid.offsetWidth / 2 - root.clientWidth / 2;
      apply();
      return true;
    };
    const tryCenter = () => {
      centerRaf = 0;
      if (centerOnMid() || centerTries++ > 10) return;
      centerRaf = requestAnimationFrame(tryCenter);
    };
    centerRaf = requestAnimationFrame(tryCenter);
    root.addEventListener("scroll", onScroll, { passive: true });
    root.addEventListener("wheel", onWheel, { passive: false });
    root.addEventListener("pointerdown", onPointerDown);
    root.addEventListener("pointermove", onPointerMove);
    root.addEventListener("pointerup", onPointerUp);
    root.addEventListener("pointercancel", onPointerUp);
    window.addEventListener("resize", sync);
    mobileMq.addEventListener("change", sync);
    reducedMq.addEventListener("change", sync);
    return () => {
      root.removeEventListener("scroll", onScroll);
      root.removeEventListener("wheel", onWheel);
      root.removeEventListener("pointerdown", onPointerDown);
      root.removeEventListener("pointermove", onPointerMove);
      root.removeEventListener("pointerup", onPointerUp);
      root.removeEventListener("pointercancel", onPointerUp);
      window.removeEventListener("resize", sync);
      mobileMq.removeEventListener("change", sync);
      reducedMq.removeEventListener("change", sync);
      if (raf) cancelAnimationFrame(raf);
      if (centerRaf) cancelAnimationFrame(centerRaf);
    };
  }, [ref, enabled]);
}
