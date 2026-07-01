"use client";
import { useRef, useState, type CSSProperties } from "react";
import type { GameView as Game } from "../lib/db/transforms";
import { gameArt } from "../lib/steam";

type Props = {
  game: Game;
  tx: number;
  ty: number;
  rot: number;
  z: number;
};

export function GameCard({ game, tx, ty, rot, z }: Props) {
  const ref = useRef<HTMLDivElement | null>(null);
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

  const base = `translateX(calc(-50% + ${tx}px)) translateY(${ty}px) rotate(${rot}deg) translateZ(0)`;
  const tiltPart = tilt
    ? ` translateY(-18px) rotateX(${-tilt.y * 8}deg) rotateY(${tilt.x * 10}deg) translateZ(20px)`
    : "";

  const style = {
    transform: base + tiltPart,
    zIndex: z,
    "--card-tint": game.tint,
  } as unknown as CSSProperties;

  return (
    <div
      ref={ref}
      className="game-card"
      style={style}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
    >
      <div
        className="poster"
        style={{
          backgroundImage: gameArt(game, "poster"),
          backgroundPosition: `center ${game.posY}`,
        }}
      />
      <div className="tint-overlay" />
      <div className="corner-tag">{game.tag}</div>
      {game.live && (
        <div className="viewer-chip">
          <span className="live-dot" />
          LIVE
        </div>
      )}
      <div className="label">
        <span className="name">{game.short}</span>
        <span className="platform">PC</span>
      </div>
    </div>
  );
}
