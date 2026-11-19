"use client";
import { useRef } from "react";
import { useCoverflow } from "../lib/useCoverflow";
import { GameCard } from "./GameCard";
import type { GameView } from "../lib/db/transforms";

type Cfg = { tx: number; ty: number; rot: number; z: number };
type Item = { id: string; game: GameView; cfg: Cfg; linked: boolean };

export function GamesStage({ games }: { games: Item[] }) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  useCoverflow(trackRef);
  return (
    <div className="card-stage">
      {/* desktop fan — unchanged */}
      <div className="stack-inner stack-desktop">
        {games.map(({ id, game, cfg, linked }) => (
          <GameCard key={id} game={game} linked={linked} tx={cfg.tx} ty={cfg.ty} rot={cfg.rot} z={cfg.z} />
        ))}
      </div>
      {/* mobile coverflow */}
      <div className="stack-inner stack-mobile" ref={trackRef}>
        {games.map(({ id, game, cfg, linked }) => (
          <GameCard key={id} game={game} linked={linked} tx={cfg.tx} ty={cfg.ty} rot={cfg.rot} z={cfg.z} />
        ))}
      </div>
    </div>
  );
}
