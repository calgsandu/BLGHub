import { getTeams } from "../lib/db/queries/teams";

export async function Leaderboard() {
  const teams = await getTeams();
  return (
    <section className="ls-section">
      <div className="ls-head">
        <div>
          <div className="ls-eyebrow">03 · Clasament</div>
          <h2 className="ls-title">Clasament global</h2>
          <p className="ls-sub">Punctaj cumulat din ultimele 4 sezoane.</p>
        </div>
      </div>
      <div className="lb-table">
        <div className="lb-head">
          <span>Loc</span>
          <span>Echipă</span>
          <span className="num">Tag</span>
          <span></span>
        </div>
        {teams.map((tm, i) => (
          <div className="lb-row" key={tm.id}>
            <span className="lb-rank">#{i + 1}</span>
            <span className="lb-team">
              <span
                className="crest"
                style={{ background: "linear-gradient(135deg, var(--blg-purple-500), var(--blg-purple-700, #5B1FB5))" }}
              >
                {tm.name.slice(0, 2).toUpperCase()}
              </span>
              <span>
                <span className="lb-name">{tm.name}</span>
                {tm.tag && <span className="lb-tag">{tm.tag}</span>}
              </span>
            </span>
            <span className="lb-pts">{tm.tag ?? "—"}</span>
            <span className="lb-bar">
              <span className="lb-bar-fill" style={{ width: "50%", background: "var(--blg-purple-500)" }} />
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
