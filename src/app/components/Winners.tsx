import Link from "next/link";
import { Trophy } from "./Icons";
import { gameArt } from "../lib/steam";
import { bgImage, bgUrl, IMG_W } from "../lib/img";
import { formatPrize } from "../lib/tournament/prize";
import { getGamesMap } from "../lib/db/queries/games";
import { getPastTournaments } from "../lib/db/queries/tournaments";
import { roFormat } from "../lib/datetime";

// Real photos pulled from @blghub.md, used as past-tournament cover art.
const IG_BY_GAME: Record<string, string> = {
  cs2: "/ig/blg-ig-cs2.webp",
  eafc26: "/ig/blg-ig-eafc2.webp",
};
const IG_ROTATION = ["/ig/blg-ig-event1.webp", "/ig/blg-ig-event2.webp", "/ig/blg-ig-offline.webp"];

export async function Winners({ gameSlug, title = "Turnee trecute" }: { gameSlug?: string; title?: string } = {}) {
  const GAMES = await getGamesMap();
  const past = (await getPastTournaments()).filter((t) => !gameSlug || t.gameSlug === gameSlug);
  // newest first; tournaments with a declared champion lead.
  const ordered = [...past].sort((a, b) => {
    const aw = a.winner ? 1 : 0, bw = b.winner ? 1 : 0;
    if (aw !== bw) return bw - aw;
    return (b.startsAt?.getTime() ?? 0) - (a.startsAt?.getTime() ?? 0);
  });
  if (ordered.length === 0) return null;
  return (
    <section className="ls-section winners-archive">
      <div className="ls-head">
        <div>
          <h2 className="ls-title">{title}</h2>
        </div>
      </div>
      <div className="winners-grid">
        {ordered.map((p, idx) => {
          const g = GAMES[p.gameSlug];
          const igSrc = IG_BY_GAME[p.gameSlug] ?? IG_ROTATION[idx % IG_ROTATION.length];
          // Poza urcată pe turneu bate stock-ul de pe Instagram — altfel un admin
          // schimbă imaginea și cardul rămâne cu aceeași fotografie generică.
          const poster =
            bgImage(p.imageUrl, IMG_W.poster) ?? bgImage(igSrc, IMG_W.poster) ?? gameArt(g, "poster");
          const posterSrc = bgUrl(poster);
          const dateStr = p.startsAt
            ? roFormat(p.startsAt, { day: "2-digit", month: "short", year: "numeric" })
            : "—";
          const alt = `${p.name}${p.winner ? ` — campion ${p.winner}` : ""} (${g?.name ?? p.gameSlug}, BLG Hub Moldova)`;
          return (
            <Link href={`/turnee/${p.slug}`} className="winner-card" key={p.id} style={{ ["--card-tint" as string]: g?.tint } as React.CSSProperties}>
              <div className="winner-poster" style={posterSrc ? undefined : { backgroundImage: poster }}>
                {posterSrc && (
                  <img className="card-cover-img" src={posterSrc} alt={alt} loading="lazy" decoding="async" />
                )}
              </div>
              <div className="winner-content">
                <div className="game-row">
                  <span>{g?.short ?? p.gameSlug}</span>
                  <span>{p.mode === "solo" ? "Solo" : "Echipă"}</span>
                </div>
                <div className="tnt">{p.name}</div>
                {p.winner ? (
                  <div className="champ">
                    <span className="medal"><Trophy size={24} /></span>
                    <span className="who">
                      <span className="name">{p.winner}</span>
                      <span className="role">
                        {p.mode === "solo" ? "Jucător câștigător" : "Echipă câștigătoare"}
                      </span>
                    </span>
                  </div>
                ) : (
                  <span className="champ champ-pending">
                    <span className="medal" aria-hidden>?</span>
                    <span className="who">
                      <span className="name">Campion neanunțat</span>
                      <span className="role">Vezi detalii turneu →</span>
                    </span>
                  </span>
                )}
                <div className="foot">
                  <span>{dateStr}</span>
                  <span className="prize">{formatPrize(p.prize)}</span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
