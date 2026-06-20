import { getGamesMap } from "../lib/db/queries/games";
import { getPastTournaments } from "../lib/db/queries/tournaments";

export async function Winners() {
  const GAMES = await getGamesMap();
  const past = await getPastTournaments();
  return (
    <section className="ls-section">
      <div className="ls-head">
        <div>
          <div className="ls-eyebrow">03 · Câștigători</div>
          <h2 className="ls-title">Câștigătorii ultimelor turnee</h2>
          <p className="ls-sub">Cine a luat trofeul pe fiecare joc — solo sau echipă.</p>
        </div>
      </div>
      <div className="winners-grid">
        {past.map((p) => {
          const g = GAMES[p.gameSlug];
          const dateStr = p.startsAt
            ? p.startsAt.toLocaleDateString("ro-RO", { day: "2-digit", month: "short", year: "numeric" })
            : "—";
          return (
            <article className="winner-card" key={p.id}>
              <div className="game-row">
                <span>{g?.short ?? p.gameSlug}</span>
                <span>{p.mode === "solo" ? "Solo" : "Echipă"}</span>
              </div>
              <div className="tnt">{p.name}</div>
              <div className="champ">
                <span className="medal">🏆</span>
                <span className="who">
                  <span className="name">{p.winner ?? "—"}</span>
                  <span className="role">{p.mode === "solo" ? "Jucător" : "Echipă"} câștigător{p.mode === "solo" ? "" : "oare"}</span>
                </span>
              </div>
              <div className="foot">
                <span>{dateStr}</span>
                <span className="prize">{p.prize ?? "—"}</span>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
