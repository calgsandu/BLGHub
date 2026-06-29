import Link from "next/link";
import { gameArt, HOME_LINEUP } from "../lib/steam";
import { getGamesMap } from "../lib/db/queries/games";
import { getActiveTournaments } from "../lib/db/queries/tournaments";

const DISCORD = "https://discord.gg/bDWcyB7h6";

export async function Tournaments({ limit }: { limit?: number }) {
  const GAMES = await getGamesMap();
  const all = await getActiveTournaments();
  const list = limit ? all.slice(0, limit) : all;
  const chips = HOME_LINEUP.map((slug) => GAMES[slug]).filter(Boolean).slice(0, 6);
  return (
    <section className="ls-section">
      <div className="ls-head">
        <div>
          <h2 className="ls-title">Turnee deschise</h2>
          <p className="ls-sub">Locuri limitate.</p>
        </div>
        <Link href="/turnee" className="ls-ghost-btn">Vezi toate →</Link>
      </div>
      {list.length === 0 ? (
        <div className="tnt-empty">
          <div className="tnt-empty-glow" aria-hidden />
          <h3 className="tnt-empty-title">Următoarea ediție se pregătește.</h3>
          <p className="tnt-empty-sub">
            Înscrierile se deschid în curând. Activează notificările pe Discord și
            prinde-ți locul înainte să se umple.
          </p>
          <div className="tnt-empty-games">
            {chips.map((g) => (
              <span
                key={g.id}
                className="tnt-empty-chip"
                style={{ ["--card-tint" as string]: g.tint } as React.CSSProperties}
              >
                <span className="dot" />
                {g.short}
              </span>
            ))}
          </div>
          <div className="tnt-empty-ctas">
            <a href={DISCORD} target="_blank" rel="noreferrer" className="btn-primary">
              Anunță-mă pe Discord<span className="arrow">→</span>
            </a>
            <a href="https://www.instagram.com/blghub.md" target="_blank" rel="noreferrer" className="btn-ghost">
              @blghub.md
            </a>
          </div>
        </div>
      ) : (
      <div className="tnt-grid">
        {list.map((tn) => {
          const g = GAMES[tn.gameSlug];
          if (!g) return null;
          const unit = tn.mode === "solo" ? "jucători" : "echipe";
          const dateStr = tn.startsAt
            ? tn.startsAt.toLocaleDateString("ro-RO", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })
            : "—";
          return (
            <article
              key={tn.id}
              className="tnt-card"
              style={{ ["--card-tint" as string]: g.tint } as React.CSSProperties}
            >
              <div className="tnt-poster" style={{ backgroundImage: gameArt(g, "poster") }} />
              <div className="tnt-top">
                <span className="tnt-game-tag">{g.short} · {tn.mode === "solo" ? "SOLO" : "ECHIPĂ"}</span>
                {tn.status === "closing" && <span className="tnt-pill closing">Se închide curând</span>}
                {tn.status === "open" && <span className="tnt-pill open">Deschis</span>}
              </div>
              <div className="tnt-body">
                <Link href={`/turnee/${tn.slug}`} className="tnt-name td-name-link">{tn.name}</Link>
                {tn.description && <p className="tnt-desc">{tn.description}</p>}
                <div className="tnt-meta">
                  <div>
                    <span className="k">Start</span>
                    <span className="v">{dateStr}</span>
                  </div>
                  <div>
                    <span className="k">Fond de premii</span>
                    <span className="v big">{tn.prize ?? "—"}</span>
                  </div>
                </div>
                {tn.maxSlots && (
                  <div className="tnt-bar-meta">
                    <span>Max {tn.maxSlots} {unit}</span>
                  </div>
                )}
                <Link href="/inregistrare" className="tnt-cta" style={{ display: "grid", placeItems: "center", textDecoration: "none" }}>
                  Înscrie-te
                </Link>
              </div>
            </article>
          );
        })}
      </div>
      )}
    </section>
  );
}
