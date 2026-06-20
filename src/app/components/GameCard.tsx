"use client";
import { useRef, useState, type CSSProperties } from "react";
import type { GameView as Game } from "../lib/db/transforms";
import { STEAM_IMG } from "../lib/steam";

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
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    setTilt({ x, y });
  };
  const onLeave = () => setTilt(null);

  const base = `translateX(calc(-50% + ${tx}px)) translateY(${ty}px) rotate(${rot}deg)`;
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
          backgroundImage: game.steamAppId ? `url(${STEAM_IMG(game.steamAppId)})` : undefined,
          backgroundPosition: `center ${game.posY}`,
        }}
      />
      <div className="tint-overlay" />
      <div className="corner-tag">{game.tag}</div>
      <div className="viewer-chip">
        <span
          className="avatar"
          style={{ "--avatar-color": game.tint } as CSSProperties & Record<string, string>}
        >
          {game.short[0]}
        </span>
        {game.live && <span className="live-dot" />}
      </div>
      <div className="label">
        <span className="name">{game.short}</span>
        <span className="platform">PC</span>
      </div>
    </div>
  );
}
