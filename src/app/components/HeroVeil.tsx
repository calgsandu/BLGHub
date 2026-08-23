"use client";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

const DarkVeil = dynamic(() => import("./DarkVeil"), { ssr: false });

/**
 * The veil is decoration: a fragment shader redrawn every frame behind the hero.
 * Loaded eagerly it lands on the main thread exactly while the page is still
 * painting — and it is the hero itself that Lighthouse measures as LCP. So it
 * waits for an idle moment, and phones skip it altogether: the shader is the
 * difference between a smooth phone and a hot one, and the hero already has its
 * CRT-wall photo underneath.
 */
export function HeroVeil() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (!window.matchMedia("(min-width: 761px)").matches) return;

    let handle = 0;
    let timer = 0;
    // After `load`, not just idle: an idle callback can fire while the page is
    // still settling, and this is the one thing on the page nobody is waiting for.
    const start = () => {
      const idle = window.requestIdleCallback;
      if (idle) handle = idle(() => setShow(true), { timeout: 3000 });
      else timer = window.setTimeout(() => setShow(true), 200);
    };

    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });

    return () => {
      window.removeEventListener("load", start);
      if (handle) window.cancelIdleCallback(handle);
      if (timer) window.clearTimeout(timer);
    };
  }, []);

  return show ? <DarkVeil speed={0.3} warpAmount={1.2} resolutionScale={0.7} /> : null;
}
