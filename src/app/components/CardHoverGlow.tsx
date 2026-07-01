"use client";

import { useEffect } from "react";

export const CARD_GLOW_SELECTOR = "[data-card-glow]";

function getCenter(el: HTMLElement) {
  const { width, height } = el.getBoundingClientRect();
  return [width / 2, height / 2] as const;
}

function getEdgeProximity(el: HTMLElement, x: number, y: number) {
  const [cx, cy] = getCenter(el);
  const dx = x - cx;
  const dy = y - cy;
  const kx = dx === 0 ? Infinity : cx / Math.abs(dx);
  const ky = dy === 0 ? Infinity : cy / Math.abs(dy);

  return Math.min(Math.max(1 / Math.min(kx, ky), 0), 1);
}

function getCursorAngle(el: HTMLElement, x: number, y: number) {
  const [cx, cy] = getCenter(el);
  const dx = x - cx;
  const dy = y - cy;

  if (dx === 0 && dy === 0) return 0;

  const degrees = Math.atan2(dy, dx) * (180 / Math.PI) + 90;
  return degrees < 0 ? degrees + 360 : degrees;
}

function prepareCard(card: HTMLElement) {
  if (card.dataset.cardGlowReady === "true") return;

  card.dataset.cardGlowReady = "true";
  card.classList.add("card-glow-card");

  if (!card.querySelector(":scope > .card-edge-light")) {
    const edgeLight = document.createElement("span");
    edgeLight.className = "card-edge-light";
    edgeLight.setAttribute("aria-hidden", "true");
    card.appendChild(edgeLight);
  }

  const handlePointerMove = (event: PointerEvent) => {
    const rect = card.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const edge = getEdgeProximity(card, x, y);
    const angle = getCursorAngle(card, x, y);

    card.style.setProperty("--edge-proximity", `${(edge * 100).toFixed(3)}`);
    card.style.setProperty("--cursor-angle", `${angle.toFixed(3)}deg`);
  };

  const handlePointerLeave = () => {
    card.style.setProperty("--edge-proximity", "0");
  };

  card.addEventListener("pointermove", handlePointerMove);
  card.addEventListener("pointerleave", handlePointerLeave);
}

export function CardHoverGlow() {
  useEffect(() => {
    const prepareAll = () => {
      document
        .querySelectorAll<HTMLElement>(CARD_GLOW_SELECTOR)
        .forEach((card) => prepareCard(card));
    };

    prepareAll();

    const observer = new MutationObserver(prepareAll);
    observer.observe(document.body, { childList: true, subtree: true });

    return () => observer.disconnect();
  }, []);

  return null;
}
