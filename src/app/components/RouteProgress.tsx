"use client";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

/**
 * Global top progress bar. Starts on internal link clicks / history navigation,
 * finishes when the pathname actually changes. DOM-driven (no re-renders).
 */
export function RouteProgress() {
  const bar = useRef<HTMLDivElement>(null);
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const raf = useRef<number>(0);
  const pathname = usePathname();

  const setState = (state: "idle" | "active" | "done") => {
    const el = bar.current;
    if (!el) return;
    if (state === "idle") {
      el.style.transition = "none";
      el.removeAttribute("data-state");
      el.style.width = "0";
      // force reflow so the next "active" transition starts from 0
      void el.offsetWidth;
      el.style.transition = "";
      el.style.width = "";
    } else {
      el.dataset.state = state;
    }
  };

  // Pathname changed → navigation finished. Cancel any queued start
  // (instant navigations, e.g. back/forward, may resolve before the rAF fires).
  useEffect(() => {
    cancelAnimationFrame(raf.current);
    if (timeout.current) clearTimeout(timeout.current);
    if (bar.current?.dataset.state !== "active") return;
    setState("done");
    const t = setTimeout(() => setState("idle"), 700);
    return () => clearTimeout(t);
  }, [pathname]);

  useEffect(() => {
    const start = () => {
      setState("idle");
      // next frame, so width:0 is committed before the grow transition
      cancelAnimationFrame(raf.current);
      raf.current = requestAnimationFrame(() => setState("active"));
      if (timeout.current) clearTimeout(timeout.current);
      // safety: never leave the bar hanging
      timeout.current = setTimeout(() => {
        setState("done");
        setTimeout(() => setState("idle"), 700);
      }, 8000);
    };

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element).closest?.("a[href]");
      if (!a || a.getAttribute("target") === "_blank" || (a as HTMLAnchorElement).hasAttribute("download")) return;
      const url = new URL((a as HTMLAnchorElement).href, location.href);
      if (url.origin !== location.origin) return;
      if (url.pathname === location.pathname) return; // same page / hash / query only
      start();
    };
    const onPop = () => start();

    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onPop);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onPop);
      if (timeout.current) clearTimeout(timeout.current);
    };
  }, []);

  return <div ref={bar} className="route-progress" aria-hidden="true" />;
}
