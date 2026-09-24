import Link from "next/link";
import { Search } from "lucide-react";
import { getPointsByPlayer, getPublicPlayers } from "../lib/db/queries/players";
import { PlayerFace } from "../components/PlayerFace";

export const revalidate = 60;
export const metadata = { title: "Jucători", alternates: { canonical: "/jucatori" } };

export default async function JucatoriPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const players = await getPublicPlayers(q);
  const points = await getPointsByPlayer(players.map((p) => p.id));

  return (
    <>
      <section className="page-hero">
        <h1>Jucătorii <span className="accent">BLG</span></h1>
        <p>Profiluri, echipe și statistici FACEIT.</p>
      </section>

      <div className="ls-wrap">
        <section className="ls-section">
          <div className="pp-toolbar">
            <form className="pl-search" action="/jucatori" method="GET">
              <Search size={16} aria-hidden />
              <input
                type="search"
                name="q"
                defaultValue={q ?? ""}
                placeholder="Caută după nume sau gamertag…"
                aria-label="Caută jucători"
              />
              <button type="submit" className="acc-btn acc-btn-sm">Caută</button>
            </form>
            {players.length > 0 && (
              <span className="pp-count">{players.length} {players.length === 1 ? "jucător" : "jucători"}</span>
            )}
          </div>

          {players.length === 0 ? (
            <p className="pp-empty">Niciun jucător găsit{q ? ` pentru „${q}”` : ""}.</p>
          ) : (
            <div className="pp-grid">
              {players.map((p) => {
                const tag = p.gamertag ?? p.name;
                const pts = points.get(p.id) ?? 0;
                return (
                  <Link key={p.id} href={`/jucatori/${p.slug}`} className="pp-card">
                    <span className="pp-face">
                      <PlayerFace photo={p.avatarUrl} config={p.avatarConfig} />
                    </span>
                    <span className="pp-id">
                      <b>{tag}</b>
                      {p.name !== tag && <span>{p.name}</span>}
                    </span>
                    <span className="pp-stats">
                      {p.faceitElo != null ? (
                        <span className="pp-elo">
                          {p.faceitSkillLevel != null && (
                            <span className={`lvl-badge lvl-${p.faceitSkillLevel}`}>LVL {p.faceitSkillLevel}</span>
                          )}
                          <b>{p.faceitElo}</b>
                        </span>
                      ) : !p.faceitNickname ? (
                        <span className="pp-muted">Fără FACEIT</span>
                      ) : (
                        <span />
                      )}
                      {pts > 0 && <span className="pp-pts"><b>{pts}</b> puncte</span>}
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </>
  );
}
