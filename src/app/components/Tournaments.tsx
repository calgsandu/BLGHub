import Link from "next/link";
import { STEAM_IMG } from "../lib/steam";
import { getGamesMap } from "../lib/db/queries/games";
import { getActiveTournaments } from "../lib/db/queries/tournaments";

export async function Tournaments({ limit }: { limit?: number }) {
  const GAMES = await getGamesMap();
  const all = await getActiveTournaments();
  const list = limit ? all.slice(0, limit) : all;
  return (
    <section className="ls-section">
      <div className="ls-head">
        <div>
          <div className="ls-eyebrow">01 · Turnee</div>
          <h2 className="ls-title">Turnee deschise</h2>
          <p className="ls-sub">Înscrierile sunt deschise. Locuri limitate, premii reale.</p>
        </div>
        <Link href="/turnee" className="ls-ghost-btn">Vezi toate →</Link>
      </div>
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
              <div className="tnt-poster" style={{ backgroundImage: g.steamAppId ? `url(${STEAM_IMG(g.steamAppId)})` : undefined }} />
              <div className="tnt-tint" />
              <div className="tnt-top">
                <span className="tnt-game-tag">{g.short} · {tn.mode === "solo" ? "SOLO" : "ECHIPĂ"}</span>
                {tn.status === "closing" && <span className="tnt-pill closing">Se închide curând</span>}
                {tn.status === "open" && <span className="tnt-pill open">Deschis</span>}
              </div>
              <div className="tnt-body">
                <div className="tnt-name">{tn.name}</div>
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
    </section>
  );
}
