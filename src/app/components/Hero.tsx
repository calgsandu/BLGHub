import Link from "next/link";
import { HOME_LINEUP } from "../lib/steam";
import { getGamesMap, getGameSlugsWithTournaments } from "../lib/db/queries/games";
import { GamesStage } from "./GamesStage";
import { HeroVeil } from "./HeroVeil";
import GlitchText from "./GlitchText";

// True circular-arc fan: positions lie on a circle (radius R≈2136) and each
// card's rotation equals its angular position, so rotation is tangent to the
// arc. tx = R·sin(φ), ty = R·(1−cos(φ)) for φ = 0/6/12/18°. Keeping rot tangent
// to ty is what makes it read as one clean arc instead of cards kicking up at
// the ends.
const LAYOUT = [
  { tx: -660, ty: 105, rot: -18, z: 1 },
  { tx: -444, ty: 47,  rot: -12, z: 2 },
  { tx: -223, ty: 12,  rot: -6,  z: 3 },
  { tx: 0,    ty: 0,   rot: 0,   z: 4 },
  { tx: 223,  ty: 12,  rot: 6,   z: 3 },
  { tx: 444,  ty: 47,  rot: 12,  z: 2 },
  { tx: 660,  ty: 105, rot: 18,  z: 1 },
];

export async function Hero() {
  const [GAMES, played] = await Promise.all([getGamesMap(), getGameSlugsWithTournaments()]);
  const offset = Math.max(0, Math.floor((LAYOUT.length - HOME_LINEUP.length) / 2));
  const items = HOME_LINEUP.map((id, i) => {
    const cfg = LAYOUT[i + offset];
    const game = GAMES[id];
    // Cardurile fără turnee rămân în evantai (decor), dar nu mai trimit link spre o pagină goală.
    return game && cfg ? { id, game, cfg, linked: played.has(id) } : null;
  }).filter((x): x is { id: string; game: (typeof GAMES)[string]; cfg: (typeof LAYOUT)[number]; linked: boolean } => x !== null);
  return (
    <section className="hero-stage">
      {/* Hoisted into <head> by React: .hero-stage::before is the LCP element and
          a CSS background is discovered far too late without a preload. */}
      <link rel="preload" as="image" href="/_next/image?url=%2Fart%2Fhero-crt-wall.webp&w=828&q=75" fetchPriority="high" />
      <div className="hero-veil" aria-hidden>
        <HeroVeil />
      </div>
      <div className="hero-headline">
        <h1 className="hero-h1">
          {/* Brandul în H1 pentru Google, fără să rupă sloganul vizual; logo-ul din nav îl arată deja. */}
          <span className="sr-only">BLG Hub: </span>
          <span>Aici se joacă </span>
          <GlitchText speed={0.75} enableOnHover={false} className="accent">
            esportul
          </GlitchText>
          <span>moldovenesc.</span>
        </h1>
        <p className="hero-sub">BLG Hub organizează turnee de EA&nbsp;FC&nbsp;26, CS2, UFC și Clash Royale în Moldova.</p>
        <div className="hero-ctas">
          <Link href="/turnee" className="btn-primary">
            Vezi turneele
            <span className="arrow">→</span>
          </Link>
          <Link href="/live" className="btn-ghost">Urmărește live</Link>
        </div>
      </div>

      <GamesStage games={items} />
    </section>
  );
}
