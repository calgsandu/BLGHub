import Link from "next/link";
import { Trophy } from "lucide-react";
import { gameArt } from "../lib/steam";
import { getGamesMap } from "../lib/db/queries/games";
import { getPastTournaments } from "../lib/db/queries/tournaments";

// Real photos pulled from @blghub.md, used as past-tournament cover art.
const IG_BY_GAME: Record<string, string> = {
  cs2: "/ig/blg-ig-cs2.jpg",
  eafc26: "/ig/blg-ig-eafc2.jpg",
};
const IG_ROTATION = ["/ig/blg-ig-event1.jpg", "/ig/blg-ig-event2.jpg", "/ig/blg-ig-offline.jpg"];

export async function Winners() {
  const GAMES = await getGamesMap();
  const past = await getPastTournaments();
  // newest first; tournaments with a declared champion lead.
  const ordered = [...past].sort((a, b) => {
    const aw = a.winner ? 1 : 0, bw = b.winner ? 1 : 0;
    if (aw !== bw) return bw - aw;
    return (b.startsAt?.getTime() ?? 0) - (a.startsAt?.getTime() ?? 0);
  });
  if (ordered.length === 0) return null;
  return (
    <section className="ls-section">
      <div className="ls-head">
        <div>
          <h2 className="ls-title">Turnee trecute</h2>
          <p className="ls-sub">Ediții încheiate și campionii lor.</p>
        </div>
      </div>
      <div className="winners-grid">
        {ordered.map((p, idx) => {
          const g = GAMES[p.gameSlug];
          const igSrc = IG_BY_GAME[p.gameSlug] ?? IG_ROTATION[idx % IG_ROTATION.length];
          const poster = igSrc ? `url(${igSrc})` : gameArt(g, "poster");
          const dateStr = p.startsAt
            ? p.startsAt.toLocaleDateString("ro-RO", { day: "2-digit", month: "short", year: "numeric" })
            : "—";
          return (
            <Link href={`/turnee/${p.slug}`} className="winner-card" key={p.id} style={{ ["--card-tint" as string]: g?.tint } as React.CSSProperties}>
              <div className="winner-poster" style={{ backgroundImage: poster }} />
              <div className="winner-content">
                <div className="game-row">
                  <span>{g?.short ?? p.gameSlug}</span>
                  <span>{p.mode === "solo" ? "Solo" : "Echipă"}</span>
                </div>
                <div className="tnt">{p.name}</div>
                {p.description && <p className="winner-desc">{p.description}</p>}
                {p.winner ? (
                  <div className="champ">
                    <span className="medal"><Trophy size={20} aria-hidden /></span>
                    <span className="who">
                      <span className="name">{p.winner}</span>
                      <span className="role">
                        {`${p.mode === "solo" ? "Jucător" : "Echipă"} câștigător${p.mode === "solo" ? "" : "oare"}`}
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
                  <span className="prize">{p.prize ?? "—"}</span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
