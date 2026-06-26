import Link from "next/link";
import { HOME_LINEUP } from "../lib/steam";
import { getGamesMap } from "../lib/db/queries/games";
import { GamesStage } from "./GamesStage";

const LAYOUT = [
  { tx: -660, ty: 96, rot: -18, z: 1 },
  { tx: -440, ty: 54, rot: -12, z: 2 },
  { tx: -220, ty: 20, rot: -6,  z: 3 },
  { tx: 0,    ty: 4,  rot: 0,   z: 4 },
  { tx: 220,  ty: 20, rot: 6,   z: 3 },
  { tx: 440,  ty: 54, rot: 12,  z: 2 },
  { tx: 660,  ty: 96, rot: 18,  z: 1 },
];

export async function Hero() {
  const GAMES = await getGamesMap();
  const items = HOME_LINEUP.map((id, i) => {
    const cfg = LAYOUT[i];
    const game = GAMES[id];
    return game && cfg ? { id, game, cfg } : null;
  }).filter((x): x is { id: string; game: (typeof GAMES)[string]; cfg: (typeof LAYOUT)[number] } => x !== null);
  return (
    <section className="hero-stage">
      <div className="bloom-layer" />
      <div className="arena-grid" />

      <div className="hero-headline">
        <h1 className="hero-h1">
          <span>Aici se joacă</span>
          <span className="accent">esportul</span>
          <span>moldovenesc.</span>
        </h1>
        <p className="hero-sub">
          CS2, Dota 2, EA FC, Tekken. Solo sau echipă.
        </p>
        <div className="hero-ctas">
          <Link href="/turnee" className="btn-primary">
            Vezi turneele
            <span className="arrow">→</span>
          </Link>
          <Link href="/live" className="btn-ghost">
            <span className="live-dot" />
            Urmărește live
          </Link>
        </div>
      </div>

      <GamesStage games={items} />
    </section>
  );
}
