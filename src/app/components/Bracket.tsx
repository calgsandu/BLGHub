import Link from "next/link";
import { Trophy } from "lucide-react";
import { getGamesMap } from "../lib/db/queries/games";
import { getPublicBrackets } from "../lib/db/queries/live";

export async function Bracket() {
  const GAMES = await getGamesMap();
  const bundles = await getPublicBrackets();
  if (bundles.length === 0) return null;
  const b = bundles[0];
  const g = GAMES[b.game];
  const sf = b.rounds.find((r) => r.label === "Semifinale")?.matches ?? [];
  const f = b.rounds.find((r) => r.label === "Finală")?.matches[0] ?? { a: "?", b: "?", sa: "—", sb: "—" };
  return (
    <section className="ls-section">
      <div className="ls-head">
        <div>
          <h2 className="ls-title">Bracket-uri active</h2>
          <p className="ls-sub">Preview · {b.title}</p>
        </div>
        <Link href="/bracket" className="ls-ghost-btn">Toate bracket-urile →</Link>
      </div>
      <div className="bracket">
        <div className="bk-col">
          <div className="bk-col-label">Semifinale · {g?.short ?? b.game}</div>
          {sf.map((m, i) => (
            <div key={i} className={`bk-match ${m.live ? "live" : ""} ${m.done ? "done" : ""}`}>
              <div className="bk-row">
                <span className={`bk-name ${m.aWin ?? (typeof m.sa === "number" && typeof m.sb === "number" && m.sa > m.sb) ? "win" : ""}`}>{m.a}</span>
                <span className="bk-score">{m.aWin && m.sa === "" ? "✓" : m.sa}</span>
              </div>
              <div className="bk-row">
                <span className={`bk-name ${m.bWin ?? (typeof m.sa === "number" && typeof m.sb === "number" && m.sb > m.sa) ? "win" : ""}`}>{m.b}</span>
                <span className="bk-score">{m.bWin && m.sb === "" ? "✓" : m.sb}</span>
              </div>
              {m.live && <span className="bk-live"><span className="pulse" />LIVE</span>}
            </div>
          ))}
        </div>
        <svg className="bk-lines" viewBox="0 0 120 320" preserveAspectRatio="none">
          <path d="M0 60 H40 V160 H80" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="1.5" />
          <path d="M0 260 H40 V160 H80" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="1.5" />
        </svg>
        <div className="bk-col">
          <div className="bk-col-label">Finală</div>
          <div className="bk-match final">
            <div className="bk-row">
              <span className="bk-name">{f.a}</span>
              <span className="bk-score">{f.sa}</span>
            </div>
            <div className="bk-row">
              <span className={`bk-name ${f.b === "?" ? "muted" : ""}`}>{f.b}</span>
              <span className={`bk-score ${f.b === "?" ? "muted" : ""}`}>{f.sb}</span>
            </div>
            <span className="bk-trophy"><Trophy size={20} aria-hidden /></span>
          </div>
        </div>
      </div>
    </section>
  );
}
