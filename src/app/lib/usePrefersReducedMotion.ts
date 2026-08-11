"use client";
import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

function subscribe(onChange: () => void): () => void {
  const query = window.matchMedia(QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/**
 * `prefers-reduced-motion`, readable during render.
 *
 * The useState + useEffect version of this had to setState synchronously inside
 * the effect, which costs a second render pass on every mount. useSyncExternalStore
 * returns the server snapshot (false, i.e. motion allowed) during SSR and the live
 * value right after hydration, so the markup matches and the preference is
 * available where it is actually needed: in render.
 */
export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false,
  );
}
