import { getTeams } from "../lib/db/queries/teams";

// Tinted crest per team so the grid reads as distinct badges, not a wall of
// identical purple. Deterministic hue from the team name.
function crestStyle(seed: string): React.CSSProperties {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) % 360;
  return { background: `linear-gradient(135deg, hsl(${h} 42% 42%), hsl(${(h + 28) % 360} 38% 26%))` };
}

export async function Leaderboard() {
  const teams = await getTeams();
  if (teams.length === 0) return null;
  return (
    <section className="ls-section">
      <div className="ls-head">
        <div>
          <h2 className="ls-title">Echipe BLG</h2>
          <p className="ls-sub">Din circuitul BLG Hub.</p>
        </div>
      </div>
      <div className="tm-grid">
        {teams.map((tm, i) => (
          <div className="tm-card" key={tm.id}>
            <span className="tm-rank">{String(i + 1).padStart(2, "0")}</span>
            <span className="tm-crest" style={crestStyle(tm.name)}>
              {tm.name.slice(0, 2).toUpperCase()}
            </span>
            <span className="tm-id">
              <span className="tm-name">{tm.name}</span>
              {tm.tag && <span className="tm-tag">{tm.tag}</span>}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
