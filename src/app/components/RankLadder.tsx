import Link from "next/link";
import type { ReactNode } from "react";

export type RankItem = {
  key: string | number;
  rank: number;
  name: string;
  avatar?: string;
  /** Chipul BLG (poză sau avatar pixel); are prioritate față de `avatar`. */
  face?: ReactNode;
  sub?: ReactNode;
  primary: number | string;
  /** Păstrat pentru compatibilitate cu apelanții; lista nu mai desenează bare. */
  barPct?: number;
  badge?: ReactNode;
  /** Profilul jucătorului; extern = FACEIT, pentru cei fără cont BLG. */
  href?: string;
  external?: boolean;
};

/** Rândul/cardul devine link când jucătorul are unde să ducă. */
function Row({ it, className, children }: { it: RankItem; className: string; children: ReactNode }) {
  if (!it.href) return <div className={className}>{children}</div>;
  if (it.external) {
    return <a href={it.href} target="_blank" rel="noopener noreferrer" className={className}>{children}</a>;
  }
  return <Link href={it.href} className={className}>{children}</Link>;
}

function Avatar({ it, className }: { it: RankItem; className: string }) {
  return (
    <span className={className}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {it.face ?? (it.avatar ? <img src={it.avatar} alt="" loading="lazy" /> : it.name.slice(0, 2).toUpperCase())}
    </span>
  );
}

/**
 * Clasamentul: primii trei ca trei carduri pe un rând (locul 1 mai lat), restul
 * ca un tabel dens. Folosit de clasamentul de jucători, BLG Index și homepage.
 */
export function RankLadder({
  items,
  primaryLabel,
}: {
  items: RankItem[];
  primaryLabel: string;
}) {
  const top = items.slice(0, 3);
  const rest = items.slice(3);

  return (
    <div className="rk">
      {top.length > 0 && (
        <ol className="rk-top">
          {top.map((it) => (
            <li key={it.key}>
              <Row it={it} className={`rk-card is-${it.rank}`}>
                <span className="rk-card-rank" aria-label={`Locul ${it.rank}`}>{it.rank}</span>
                <Avatar it={it} className="rk-card-av" />
                <span className="rk-card-id">
                  <span className="rk-card-name">{it.name}</span>
                  {it.sub && <span className="rk-sub">{it.sub}</span>}
                </span>
                <span className="rk-card-stat">
                  <b>{it.primary}</b>
                  <span>{primaryLabel}</span>
                </span>
                {it.badge && <span className="rk-card-badge">{it.badge}</span>}
              </Row>
            </li>
          ))}
        </ol>
      )}

      {rest.length > 0 && (
        <ol className="rk-list" start={4}>
          {rest.map((it) => (
            <li key={it.key}>
              <Row it={it} className="rk-row">
                <span className="rk-row-rank">{it.rank}</span>
                <Avatar it={it} className="rk-row-av" />
                <span className="rk-row-id">
                  <span className="rk-row-name">{it.name}</span>
                  {it.sub && <span className="rk-sub">{it.sub}</span>}
                </span>
                <span className="rk-row-badge">{it.badge}</span>
                <span className="rk-row-stat">
                  <b>{it.primary}</b>
                  <span>{primaryLabel}</span>
                </span>
              </Row>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

/** FACEIT skill-level pill, color graded 1→10. */
export function LevelBadge({ level }: { level: number }) {
  const lvl = Math.min(10, Math.max(1, level));
  return <span className={`lvl-badge lvl-${lvl}`}>LVL {lvl}</span>;
}
