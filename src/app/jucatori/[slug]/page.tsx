import Link from "next/link";
import { notFound } from "next/navigation";
import { Trophy } from "lucide-react";
import {
  getPlayerBySlug, getPlayerPoints, getPlayerTeams, getPlayerTournaments,
} from "../../lib/db/queries/players";
import { BlgAvatar } from "../../components/BlgAvatar";
import { toClientAvatarConfig } from "../../lib/avatar";
import { FaceitStatsCard } from "../../cont/FaceitStatsCard";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const player = await getPlayerBySlug(slug);
  return { title: `${player?.gamertag ?? player?.name ?? "Jucător"} - BLG Hub` };
}

export default async function JucatorPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const player = await getPlayerBySlug(slug);
  if (!player) notFound();

  const [playerTeams, playerTournaments, points] = await Promise.all([
    getPlayerTeams(player.id),
    getPlayerTournaments(player.id),
    getPlayerPoints(player.id),
  ]);
  const wins = playerTournaments.filter((t) => t.won).length;

  return (
    <>
      <section className="page-hero" style={{ paddingBottom: 20 }}>
        <h1>{player.gamertag ?? player.name}</h1>
      </section>

      <div className="ls-wrap">
        <div className="acc">
          <section className="acc-id-band" aria-label="Profil jucător">
            <div className="acc-id-avatar">
              <div className="acc-id-avatar-frame">
                <BlgAvatar config={toClientAvatarConfig(player.avatarConfig)} label="" />
              </div>
            </div>
            <div className="acc-id-info">
              <h2 style={{ margin: 0 }}>{player.gamertag ?? player.name}</h2>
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
            </div>
            <div className="acc-id-stats" aria-label="Statistici BLG">
              <div className="acc-id-stat"><b>{points}</b><span>Puncte BLG</span></div>
              <div className="acc-id-stat"><b>{playerTournaments.length}</b><span>Turnee</span></div>
              <div className="acc-id-stat"><b>{wins}</b><span>Victorii</span></div>
            </div>
          </section>

          <div className="acc-panel-grid" style={{ marginTop: 24 }}>
            <div className="acc-col">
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
              <FaceitStatsCard
                faceitId={player.faceitId}
                elo={player.faceitElo}
                level={player.faceitSkillLevel}
                showLinkCta={false}
              />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
