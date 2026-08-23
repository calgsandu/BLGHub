import { getPartners } from "../lib/db/queries/partners";
import { bgImage, cdn, IMG_W } from "../lib/img";
import type { Partner } from "../lib/db/schema";

const TIER_TAG: Record<Partner["tier"], string> = {
  principal: "Partener principal",
  media: "Partener media",
  partener: "Partener",
};

function igHandle(url: string | null): string | null {
  if (!url) return null;
  const m = url.match(/instagram\.com\/([^/?#]+)/i);
  return m ? `@${m[1]}` : null;
}

function Tile({ p, principal }: { p: Partner; principal?: boolean }) {
  const handle = igHandle(p.url);
  const inner = (
    <>
      <div className="prt-logo">
        {p.logoUrl ? (
          <img src={cdn(p.logoUrl, 100)} alt={p.name} loading="lazy" />
        ) : (
          <span className="prt-fallback">{p.name.slice(0, 2)}</span>
        )}
      </div>
      <div className="prt-info">
        <span className="prt-tier">{TIER_TAG[p.tier]}</span>
        <span className="prt-name">{p.name}</span>
        {handle && <span className="prt-handle">{handle}</span>}
      </div>
    </>
  );
  const cls = `prt-tile${principal ? " is-principal" : ""}`;
  const style =
    principal && p.logoUrl
      ? ({ ["--prt-bg" as string]: bgImage(p.logoUrl, IMG_W.poster) } as React.CSSProperties)
      : undefined;
  return p.url ? (
    <a className={cls} style={style} href={p.url} target="_blank" rel="noreferrer" title={p.name}>
      {inner}
    </a>
  ) : (
    <div className={cls} style={style} title={p.name}>
      {inner}
    </div>
  );
}

export async function Partners() {
  const partners = await getPartners();
  if (partners.length === 0) return null;

  const principal = partners.find((p) => p.tier === "principal");
  const rest = partners.filter((p) => p !== principal);
  const ordered = principal ? [principal, ...rest] : partners;

  return (
    <section className="ls-section prt-section">
      <div className="ls-head">
        <div>
          <h2 className="ls-title">Cei care fac jocul posibil</h2>
        </div>
      </div>
      {/* data-count: bento-ul de 4 coloane lasă găuri sub 4 parteneri. */}
      <div className="prt-bento" data-count={ordered.length}>
        {ordered.map((p) => (
          <Tile key={p.id} p={p} principal={p === principal} />
        ))}
      </div>
    </section>
  );
}
