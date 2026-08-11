import Link from "next/link";
import { notFound } from "next/navigation";
import { Medal, Swords, Trophy } from "lucide-react";
import {
  getPlayerBySlug, getPlayerMatchStats, getPlayerPoints, getPlayerResults,
  getPlayerTeams, getPlayerTournaments,
} from "../../lib/db/queries/players";
import { BlgAvatar } from "../../components/BlgAvatar";
import { CountUp } from "../../components/CountUp";
import { PointsBars, RateRing, WinLossStrip } from "../../components/StatViz";
import { toClientAvatarConfig } from "../../lib/avatar";
import { FaceitStatsCard } from "../../cont/FaceitStatsCard";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const player = await getPlayerBySlug(slug);
  return { title: `${player?.gamertag ?? player?.name ?? "Jucător"} - BLG Hub` };
}

function placementLabel(p: number): string {
  return p === 1 ? "🥇 1" : p === 2 ? "🥈 2" : p === 3 ? "🥉 3" : `#${p}`;
}

export default async function JucatorPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const player = await getPlayerBySlug(slug);
  if (!player) notFound();

  const [playerTeams, playerTournaments, points, results, matchStats] = await Promise.all([
    getPlayerTeams(player.id),
    getPlayerTournaments(player.id),
    getPlayerPoints(player.id),
    getPlayerResults(player.id),
    getPlayerMatchStats(player.id),
  ]);
  const wins = playerTournaments.filter((t) => t.won).length;
  const winRate = matchStats.played > 0 ? (matchStats.won / matchStats.played) * 100 : null;

  return (
    <>
      <div className="ls-wrap" style={{ paddingTop: 48 }}>
        <div className="acc">
          <section className="acc-id-band" aria-label="Profil jucător">
            <div className="acc-id-avatar">
              <div className="acc-id-avatar-frame">
                <BlgAvatar config={toClientAvatarConfig(player.avatarConfig)} label="" />
              </div>
            </div>
            <div className="acc-id-info">
              <h1 style={{ margin: 0 }}>{player.gamertag ?? player.name}</h1>
              <div className="acc-id-meta">
                {player.faceitNickname && <span>FACEIT {player.faceitNickname}</span>}
                {player.country && <span>{player.country.toUpperCase()}</span>}
                {player.faceitSkillLevel != null && (
                  <span className={`lvl-badge lvl-${player.faceitSkillLevel}`}>LVL {player.faceitSkillLevel}</span>
                )}
                {playerTeams.map((t) => (
                  <span key={t.id} className="enr-badge">{t.tag ?? t.name}</span>
                ))}
              </div>
              {matchStats.form.length > 0 && (
                <div style={{ marginTop: 10 }}>
                  <WinLossStrip form={matchStats.form} />
                </div>
              )}
            </div>
            <div className="acc-id-stats" aria-label="Statistici BLG">
              <div className="acc-id-stat"><b><CountUp value={points} /></b><span>Puncte BLG</span></div>
              <div className="acc-id-stat"><b><CountUp value={playerTournaments.length} /></b><span>Turnee</span></div>
              <div className="acc-id-stat"><b><CountUp value={wins} /></b><span>Victorii</span></div>
            </div>
          </section>

          <div className="acc-panel-grid" style={{ marginTop: 24 }}>
            <div className="acc-col">
              <section className="acc-card">
                <div className="acc-card-head">
                  <h2 className="acc-card-title">Rezultate</h2>
                  {results.length > 0
                    ? <span className="acc-card-count">{results.length}</span>
                    : <Medal size={18} aria-hidden />}
                </div>
                {results.length === 0 ? (
                  <p className="acc-empty">Niciun rezultat punctat încă.</p>
                ) : (
                  <table className="res-table">
                    <thead>
                      <tr><th>Turneu</th><th>Joc</th><th>Loc</th><th>Puncte</th></tr>
                    </thead>
                    <tbody>
                      {results.map((r) => (
                        <tr key={`${r.tournamentId}`}>
                          <td><Link href={`/turnee/${r.tournamentSlug}`} className="acc-link">{r.tournamentName}</Link></td>
                          <td className="res-muted">{r.gameShort}</td>
                          <td data-place={r.placement <= 3 ? r.placement : undefined}>{placementLabel(r.placement)}</td>
                          <td className="res-points">{r.points}p</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </section>

              <section className="acc-card">
                <div className="acc-card-head">
                  <h2 className="acc-card-title">Turnee jucate</h2>
                  {playerTournaments.length > 0
                    ? <span className="acc-card-count">{playerTournaments.length}</span>
                    : <Trophy size={18} aria-hidden />}
                </div>
                {playerTournaments.length === 0 ? (
                  <p className="acc-empty">Niciun turneu jucat încă.</p>
                ) : (
                  playerTournaments.map((t) => (
                    <div key={t.id} className="acc-row">
                      <span className="acc-row-main">
                        <Link href={`/turnee/${t.slug}`} className="acc-link">{t.name}</Link>
                        <span className="acc-sub"> · {t.gameShort}</span>
                      </span>
                      {t.won && <span style={{ color: "var(--blg-mvp-gold)" }}>🏆 câștigător</span>}
                    </div>
                  ))
                )}
              </section>
            </div>

            <div className="acc-col">
              {(matchStats.played > 0 || results.length > 0) && (
                <section className="acc-card">
                  <div className="acc-card-head">
                    <h2 className="acc-card-title">Performanță BLG</h2>
                    <Swords size={18} aria-hidden />
                  </div>
                  <div className="perf-row">
                    {winRate != null && <RateRing pct={winRate} label="Win rate meciuri" />}
                    <div className="acc-stats-grid" style={{ flex: 1 }}>
                      <div className="acc-stat-box"><b><CountUp value={matchStats.played} /></b><span>Meciuri</span></div>
                      <div className="acc-stat-box"><b><CountUp value={matchStats.won} /></b><span>Câștigate</span></div>
                    </div>
                  </div>
                  {results.length > 0 && (
                    <PointsBars
                      bars={results.slice(0, 6).map((r) => ({ label: r.tournamentName, value: r.points }))}
                    />
                  )}
                </section>
              )}
              <FaceitStatsCard
                faceitId={player.faceitId}
                elo={player.faceitElo}
                level={player.faceitSkillLevel}
                showLinkCta={false}
                showRefreshAction={false}
              />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
