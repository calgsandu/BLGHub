import type { ReactNode } from "react";

export type RankItem = {
  key: string | number;
  rank: number;
  name: string;
  avatar?: string;
  sub?: ReactNode;
  primary: number | string;
  /** 0–100, drives the ladder bar width. Omit to hide the bar. */
  barPct?: number;
  badge?: ReactNode;
};

function Avatar({ name, avatar }: { name: string; avatar?: string }) {
  return (
    <span className="rk-av">
      {avatar ? <img src={avatar} alt="" loading="lazy" /> : name.slice(0, 2).toUpperCase()}
    </span>
  );
}

const PLACE = ["is-1", "is-2", "is-3"];

/**
 * Broadcast ladder: top 3 as a raised podium, the rest as a dense list with a
 * normalized stat bar. Shared by the player and BLG-Index clasamente.
 */
export function RankLadder({
  items,
  primaryLabel,
}: {
  items: RankItem[];
  primaryLabel: string;
}) {
  const podium = items.slice(0, 3);
  const rest = items.slice(3);

  return (
    <div className="rk-block">
      {podium.length > 0 && (
        <div className="rk-podium">
          {podium.map((it) => (
            <div className={`rk-stand ${PLACE[it.rank - 1] ?? ""}`} key={it.key}>
              <div className="rk-stand-card">
                {/* Pe desktop locul se citește din treaptă; cifra din card e pentru mobil. */}
                <span className="rk-stand-rank">{it.rank}</span>
                <Avatar name={it.name} avatar={it.avatar} />
                <div className="rk-stand-mid">
                  <span className="rk-stand-name">{it.name}</span>
                  {it.sub && <span className="rk-sub">{it.sub}</span>}
                </div>
                <div className="rk-stand-stat">
                  <b>{it.primary}</b>
                  <span>{primaryLabel}</span>
                </div>
                {it.badge}
              </div>
              <div className="rk-stand-block" aria-hidden><span>{it.rank}</span></div>
            </div>
          ))}
        </div>
      )}

      {rest.length > 0 && (
        <div className="rk-ladder">
          {rest.map((it) => (
            <div className="rk-row" key={it.key}>
              <span className="rk-row-rank">{it.rank}</span>
              <span className="rk-row-player">
                <Avatar name={it.name} avatar={it.avatar} />
                <span className="rk-row-id">
                  <span className="rk-row-name">{it.name}</span>
                  {it.sub && <span className="rk-sub">{it.sub}</span>}
                </span>
              </span>
              {it.barPct != null ? (
                <span className="rk-bar-wrap">
                  <span className="rk-bar">
                    <i style={{ ["--p" as string]: (it.barPct / 100).toFixed(3) }} />
                  </span>
                </span>
              ) : (
                <span />
              )}
              <span className="rk-row-primary">
                {it.badge}
                <b>{it.primary}</b>
                <span>{primaryLabel}</span>
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** FACEIT skill-level pill, color graded 1→10. */
export function LevelBadge({ level }: { level: number }) {
  const lvl = Math.min(10, Math.max(1, level));
  return <span className={`lvl-badge lvl-${lvl}`}>LVL {lvl}</span>;
}
