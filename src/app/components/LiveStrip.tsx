import Link from "next/link";
import { LIVE_MATCHES } from "../lib/data";
import { STEAM_HEADER } from "../lib/steam";
import { getGamesMap } from "../lib/db/queries/games";

export async function LiveStrip() {
  const GAMES = await getGamesMap();
  return (
    <section className="ls-section">
      <div className="ls-head">
        <div>
          <div className="ls-eyebrow live"><span className="dot" />Live acum</div>
          <h2 className="ls-title">Live acum</h2>
          <p className="ls-sub">Trei meciuri în desfășurare — bagă-te pe stream.</p>
        </div>
        <Link href="/live" className="ls-ghost-btn">Toate stream-urile →</Link>
      </div>
      <div className="live-grid">
        {LIVE_MATCHES.map((m, i) => {
          const g = GAMES[m.game];
          return (
            <article className="live-card" key={i}>
              <div className="live-banner" style={{ backgroundImage: g?.steamAppId ? `url(${STEAM_HEADER(g.steamAppId)})` : undefined }}>
                <span className="live-tag"><span className="pulse" />LIVE</span>
                <span className="live-viewers">{m.viewers}</span>
              </div>
              <div className="live-body">
                <div className="live-meta">
                  {g?.short ?? m.game} · {m.stage === "semis" ? "Semifinală" : "Finală"} · BO3
                  {m.map ? ` · ${m.map}` : ""}
                </div>
                <div className="live-teams">
                  <div className="lt">
                    <span className="crest" style={{ background: "linear-gradient(135deg,#5B1FB5,#7B2CFF)" }}>
                      {m.a.slice(0, 2).toUpperCase()}
                    </span>
                    <span className="name">{m.a}</span>
                  </div>
                  <div className="ls-score">{m.sa}<span className="sep">—</span>{m.sb}</div>
                  <div className="lt">
                    <span className="crest" style={{ background: "linear-gradient(135deg,#FF3D5A,#C9213B)" }}>
                      {m.b.slice(0, 2).toUpperCase()}
                    </span>
                    <span className="name">{m.b}</span>
                  </div>
                </div>
                <Link href={`/live?m=${i}`} className="live-cta" style={{ display: "grid", placeItems: "center" }}>
                  Vezi stream →
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
