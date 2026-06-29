import Link from "next/link";
import { gameArt } from "../lib/steam";
import { getGamesMap } from "../lib/db/queries/games";
import { getActiveTournaments, getPastTournaments } from "../lib/db/queries/tournaments";

export const dynamic = "force-dynamic";

export const metadata = { title: "Turnee — BLG Hub" };

export default async function TurneePage() {
  const GAMES = await getGamesMap();
  const tournaments = await getActiveTournaments();
  const past = await getPastTournaments();

  return (
    <>
      <section className="page-hero">
        <div className="arena-grid" />
        <h1>Turnee <span className="accent">Esports</span></h1>
        <p>Toate competițiile BLG Hub. Solo, 1v1, echipe. Filtrează după joc sau mod de joc.</p>
      </section>

      <div className="ls-wrap">
        <section className="ls-section">
          <div className="ls-head">
            <div>
              <h2 className="ls-title">Înscrieri deschise</h2>
              <p className="ls-sub">Locuri limitate. Înscrierea închide cu 24h înainte de start.</p>
            </div>
          </div>
          {tournaments.length === 0 ? (
            <div className="tnt-empty">
              <p>Nu sunt înscrieri deschise acum. Următoarele turnee se anunță în curând.</p>
              <a href="https://www.instagram.com/blghub.md" target="_blank" rel="noreferrer" className="ls-ghost-btn">
                Urmărește @blghub.md →
              </a>
            </div>
          ) : (
          <div className="tnt-grid">
            {tournaments.map((tn) => {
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
                    {tn.format && (
                      <div className="caption" style={{ color: "var(--fg-4)" }}>
                        Format: {tn.format}
                      </div>
                    )}
                    {tn.maxSlots && (
                      <div className="tnt-bar-meta">
                        <span>Max {tn.maxSlots} {unit}</span>
                      </div>
                    )}
                    <Link href="/inregistrare" className="tnt-cta" style={{ display: "grid", placeItems: "center" }}>
                      Înscrie-te
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
          )}
        </section>

        <section className="ls-section">
          <div className="ls-head">
            <div>
              <h2 className="ls-title">Turnee anterioare</h2>
              <p className="ls-sub">Câștigătorii edițiilor trecute și premiile distribuite.</p>
            </div>
          </div>
          <div className="lb-table">
            <div className="lb-head">
              <span>Turneu</span>
              <span>Joc · Mod</span>
              <span className="num">Câștigător</span>
              <span className="num">Dată</span>
              <span></span>
            </div>
            {past.map((p) => {
              const g = GAMES[p.gameSlug];
              const dateStr = p.startsAt
                ? p.startsAt.toLocaleDateString("ro-RO", { day: "2-digit", month: "short", year: "numeric" })
                : "—";
              return (
                <div className="lb-row" key={p.id}>
                  <Link href={`/turnee/${p.slug}`} className="lb-name-link" style={{ fontFamily: "var(--font-display)", fontSize: 16, textTransform: "uppercase" }}>{p.name}</Link>
                  <span className="lb-tag">{g?.short ?? p.gameSlug} · {p.mode === "solo" ? "SOLO" : "ECHIPĂ"}</span>
                  <span className="lb-pts">🏆 {p.winner ?? "—"}</span>
                  <span className="lb-wl mono">{dateStr}</span>
                  <span className="lb-tag" style={{ color: "var(--blg-mvp-gold)" }}>{p.prize ?? "—"}</span>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </>
  );
}
