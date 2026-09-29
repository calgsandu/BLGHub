import Link from "next/link";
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
        <h2 className="ls-title">Echipe</h2>
      </div>
      <ol className="rk-list tm-list">
        {teams.map((tm) => (
          <li key={tm.id}>
            <Link href={`/echipe/${tm.id}`} className="rk-row">
              <span className="rk-row-av tm-crest" style={crestStyle(tm.name)}>
                {tm.name.slice(0, 2).toUpperCase()}
              </span>
              <span className="rk-row-id">
                <span className="rk-row-name">{tm.name}</span>
                {tm.tag && <span className="rk-sub">{tm.tag}</span>}
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
