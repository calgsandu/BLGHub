import Link from "next/link";
import { HOME_LINEUP } from "../lib/steam";
import { getGamesMap } from "../lib/db/queries/games";
import { GameCard } from "./GameCard";
import {
  IconBolt,
  IconController,
  IconHeadset,
  IconPC,
  IconPhone,
  IconTrophy,
} from "./DeviceIcons";

const LAYOUT = [
  { tx: -460, ty: 60, rot: -14, z: 1 },
  { tx: -240, ty: 20, rot: -7,  z: 2 },
  { tx: 0,    ty: 0,  rot: 0,   z: 3 },
  { tx: 240,  ty: 20, rot: 7,   z: 2 },
  { tx: 460,  ty: 60, rot: 14,  z: 1 },
];

export async function Hero() {
  const GAMES = await getGamesMap();
  return (
    <section className="hero-stage">
      <div className="bloom-layer" />
      <div className="arena-grid" />

      <div className="hero-headline">
        <div className="hero-chip">
          <span className="dot" />
          <span>Esports · Moldova</span>
          <span className="sep">—</span>
          <span>Turnee tot anul</span>
        </div>
        <h1 className="hero-h1">
          <span>Arena</span>
          <span className="accent">jucătorilor</span>
          <span>din Moldova.</span>
        </h1>
        <p className="hero-sub">
          De la <strong>CS2</strong> la <strong>Tekken</strong>, de la solo la 5v5 — competiții cu reguli serioase, casteri buni și premii care contează. <strong>Tu joci, noi punem scena.</strong>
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

      <div
        className="float-deco"
        style={{ top: 110, left: 80, ["--deco-rot" as string]: "-10deg" } as React.CSSProperties}
      >
        <IconController size={128} />
      </div>
      <div
        className="float-deco delay-1"
        style={{ top: 90, right: 70, ["--deco-rot" as string]: "10deg" } as React.CSSProperties}
      >
        <IconPC size={130} />
      </div>
      <div
        className="float-deco delay-2"
        style={{ top: 280, left: 200, ["--deco-rot" as string]: "8deg" } as React.CSSProperties}
      >
        <IconPhone size={56} />
      </div>
      <div
        className="float-deco"
        style={{ top: 250, right: 230, ["--deco-rot" as string]: "-12deg", animationDelay: "-3s" } as React.CSSProperties}
      >
        <IconHeadset size={92} />
      </div>
      <div
        className="float-deco delay-1"
        style={{ top: 420, left: 110, ["--deco-rot" as string]: "6deg" } as React.CSSProperties}
      >
        <IconTrophy size={86} />
      </div>
      <div
        className="float-deco delay-2"
        style={{ top: 440, right: 130, ["--deco-rot" as string]: "16deg" } as React.CSSProperties}
      >
        <IconBolt size={54} />
      </div>

      <div className="card-stage">
        <div className="stack-inner">
          {HOME_LINEUP.map((id, i) => {
            const cfg = LAYOUT[i];
            const game = GAMES[id];
            if (!game) return null;
            return (
              <GameCard
                key={id}
                game={game}
                tx={cfg.tx}
                ty={cfg.ty}
                rot={cfg.rot}
                z={cfg.z}
              />
            );
          })}
        </div>
      </div>

      <div className="hero-ticker">
        <span>BLG HUB · CHIȘINĂU</span>
        <span style={{ opacity: 0.3 }}>·</span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
          <span className="live-pulse" />
          Streamuri live în desfășurare
        </span>
        <span style={{ opacity: 0.3 }}>·</span>
        <span>Solo · 1v1 · 5v5</span>
      </div>
    </section>
  );
}
