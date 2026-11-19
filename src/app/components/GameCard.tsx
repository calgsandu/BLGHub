"use client";
import Link from "next/link";
import { useRef, useState, type CSSProperties } from "react";
import type { GameView as Game } from "../lib/db/transforms";
import { gameArt } from "../lib/steam";

type Props = {
  game: Game;
  /** Fals pentru jocurile fără turnee: card decorativ, fără link spre o pagină goală. */
  linked: boolean;
  tx: number;
  ty: number;
  rot: number;
  z: number;
};

export function GameCard({ game, linked, tx, ty, rot, z }: Props) {
  const ref = useRef<HTMLAnchorElement & HTMLDivElement>(null);
  const [tilt, setTilt] = useState<{ x: number; y: number } | null>(null);

  const onMove = (e: React.MouseEvent) => {
    const el = ref.current;
    if (!el) return;
    // On mobile the cards are driven by the coverflow scroll effect, which writes
    // el.style.transform imperatively. A hover tilt here would re-render and clobber
    // it, breaking the fan — so skip tilt at the coverflow breakpoint.
    if (window.matchMedia("(max-width: 760px)").matches) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    setTilt({ x, y });
  };
  const onLeave = () => setTilt(null);

  const onClick = (e: React.MouseEvent) => {
    const el = ref.current;
    // On mobile coverflow, tapping a non-centered card centers it instead of navigating.
    if (el && window.matchMedia("(max-width: 760px)").matches) {
      const cf = Number(getComputedStyle(el).getPropertyValue("--cf") || "1");
      if (cf < 0.75) {
        e.preventDefault();
        el.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
      }
    }
  };

  const base = `translateX(calc(-50% + ${tx}px)) translateY(${ty}px) rotate(${rot}deg) translateZ(0)`;
  const tiltPart = tilt
    ? ` translateY(-18px) rotateX(${-tilt.y * 8}deg) rotateY(${tilt.x * 10}deg) translateZ(20px)`
    : "";

  const style = {
    transform: base + tiltPart,
    zIndex: z,
    "--card-tint": game.tint,
  } as unknown as CSSProperties;

  const inner = (
    <>
      <div
        className="poster"
        style={{
          backgroundImage: gameArt(game, "poster"),
          backgroundPosition: `center ${game.posY}`,
        }}
      />
      <div className="tint-overlay" />
      <div className="corner-tag" aria-hidden>{game.tag}</div>
      <div className="label">
        <span className="name">{game.short}</span>
      </div>
    </>
  );

  if (!linked) {
    return (
      <div ref={ref} className="game-card" style={style} aria-hidden onMouseMove={onMove} onMouseLeave={onLeave} onClick={onClick}>
        {inner}
      </div>
    );
  }

  return (
    <Link
      ref={ref}
      href={`/jocuri/${game.slug}`}
      className="game-card"
      style={style}
      aria-label={`${game.short}: turnee ${game.name}`}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      onClick={onClick}
    >
      {inner}
    </Link>
  );
}
