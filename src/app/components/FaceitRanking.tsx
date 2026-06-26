import { faceitConfigured } from "../lib/faceit/client";
import { getChampionshipRanking } from "../lib/faceit/championship";

export async function FaceitRanking({
  championshipId,
  gameKey,
}: {
  championshipId: string | null;
  gameKey: string;
}) {
  if (!faceitConfigured())
    return (
      <p className="adm-note">
        Setează <code>FACEIT_API_KEY</code> în env pentru a încărca ranking-ul.
      </p>
    );
  if (!championshipId)
    return <p className="adm-note">Adaugă un FACEIT Championship ID în tab-ul Setup.</p>;

  const { rows } = await getChampionshipRanking(championshipId, gameKey);
  if (rows.length === 0)
    return (
      <p className="adm-note">
        Niciun jucător găsit pentru acest championship / joc (<code>{gameKey}</code>).
      </p>
    );

  return (
    <div className="lb-table">
      <div className="lb-head">
        <span>Loc</span>
        <span>Jucător</span>
        <span className="num">Nivel</span>
        <span className="num">ELO</span>
      </div>
      {rows.map((r) => (
        <div className="lb-row" key={r.playerId}>
          <span className="lb-rank">#{r.rank}</span>
          <span className="lb-team">
            <span
              className="crest"
              style={{
                background:
                  "linear-gradient(135deg, var(--blg-purple-500), var(--blg-purple-700, #5B1FB5))",
              }}
            >
              {r.nickname.slice(0, 2).toUpperCase()}
            </span>
            {r.nickname}
          </span>
          <span className="num">{r.skillLevel}</span>
          <span className="num">{r.elo}</span>
        </div>
      ))}
    </div>
  );
}
