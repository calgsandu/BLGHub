"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

/**
 * Keeps live pages fresh without polling a tab nobody is looking at: the timer
 * skips hidden tabs and a single refresh fires when the tab comes back. The
 * default matches the 15s ISR window of /live — refreshing faster than the page
 * can change just re-renders identical HTML.
 */
export function Poller({ intervalMs = 15000 }: { intervalMs?: number }) {
  const router = useRouter();
  useEffect(() => {
    const id = setInterval(() => {
      if (!document.hidden) router.refresh();
    }, intervalMs);
    const onVisibility = () => {
      if (!document.hidden) router.refresh();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [router, intervalMs]);
  return null;
}
