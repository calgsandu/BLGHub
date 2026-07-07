import Link from "next/link";
import { Search } from "lucide-react";
import { getPublicPlayers } from "../lib/db/queries/players";
import { BlgAvatar } from "../components/BlgAvatar";
import { toClientAvatarConfig } from "../lib/avatar";

export const dynamic = "force-dynamic";
export const metadata = { title: "Jucători - BLG Hub" };

export default async function JucatoriPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const players = await getPublicPlayers(q);

  return (
    <>
      <section className="page-hero">
        <h1>Jucătorii <span className="accent">BLG</span></h1>
        <p>Profiluri, echipe și statistici FACEIT.</p>
      </section>

      <div className="ls-wrap">
        <section className="ls-section">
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

          {players.length === 0 ? (
            <p style={{ color: "var(--fg-3)" }}>Niciun jucător găsit{q ? ` pentru „${q}"` : ""}.</p>
          ) : (
            <div className="pl-grid">
              {players.map((p) => (
                <Link key={p.id} href={`/jucatori/${p.slug}`} className="pl-card">
                  <span className="pl-card-avatar">
                    <BlgAvatar config={toClientAvatarConfig(p.avatarConfig)} label="" />
                  </span>
                  <span className="pl-card-main">
                    <b>{p.gamertag ?? p.name}</b>
                    {p.faceitNickname && <span className="pl-card-sub">FACEIT {p.faceitNickname}</span>}
                  </span>
                  <span className="pl-card-badges">
                    {p.faceitElo != null && <span className="pl-elo">{p.faceitElo}</span>}
                    {p.faceitSkillLevel != null && (
                      <span className={`lvl-badge lvl-${p.faceitSkillLevel}`}>LVL {p.faceitSkillLevel}</span>
                    )}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
}
