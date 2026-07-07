import Link from "next/link";
import { Crown, RotateCcw, Trophy, UserRound } from "lucide-react";
import { eq } from "drizzle-orm";
import { db } from "../../../lib/db/index";
import { teams } from "../../../lib/db/schema";
import { getCurrentUser } from "../../../lib/auth/session";
import { getPlayerByUserId } from "../../../lib/db/queries/account";
import { getTeamMembersDetailed, getTeamTournaments } from "../../../lib/db/queries/teams";
import { TeamBadge } from "../../../components/TeamBadge";
import { BlgAvatar } from "../../../components/BlgAvatar";
import { CountUp } from "../../../components/CountUp";
import { InviteForm } from "./InviteForm";
import { removeMember } from "../actions";

export const dynamic = "force-dynamic";

const ROLE_ICON = { captain: Crown, player: UserRound, sub: RotateCcw } as const;
const ROLE_LABEL = { captain: "căpitan", player: "jucător", sub: "rezervă" } as const;

export default async function EchipaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const teamId = Number(id);

  const user = await getCurrentUser();
  if (!user) return null;
  const player = await getPlayerByUserId(user.id);

  const [team] = await db.select().from(teams).where(eq(teams.id, teamId));
  if (!team) return <div className="acc"><section className="acc-card"><p className="acc-empty">Echipă negăsită.</p></section></div>;

  const isCaptain = player?.id === team.captainPlayerId;
  const [members, teamTournaments] = await Promise.all([
    getTeamMembersDetailed(teamId),
    getTeamTournaments(teamId),
  ]);

  const active = members.filter((m) => m.status === "active");
  const elos = active.map((m) => m.faceitElo).filter((x): x is number => x != null);
  const avgElo = elos.length ? Math.round(elos.reduce((s, x) => s + x, 0) / elos.length) : null;
  const wins = teamTournaments.filter((t) => t.won).length;

  return (
    <>
      <div className="acc" style={{ paddingTop: 48 }}>
        <section className="acc-id-band" aria-label="Echipă">
          <div className="acc-id-avatar">
            <div className="acc-id-avatar-frame" style={{ display: "grid", placeItems: "center" }}>
              <TeamBadge name={team.name} tag={team.tag} logoUrl={team.logoUrl} size={72} />
            </div>
          </div>
          <div className="acc-id-info">
            <h1>{team.name}{team.tag ? <span className="accent"> [{team.tag}]</span> : null}</h1>
            <div className="acc-id-meta">
              <span>{active.length} membri</span>
              {avgElo != null && <span>{avgElo} elo mediu</span>}
            </div>
          </div>
          <div className="acc-id-stats" aria-label="Statistici echipă">
            <div className="acc-id-stat"><b><CountUp value={teamTournaments.length} /></b><span>Turnee</span></div>
            <div className="acc-id-stat"><b><CountUp value={wins} /></b><span>Victorii</span></div>
            <div className="acc-id-stat"><b>{avgElo != null ? <CountUp value={avgElo} /> : "—"}</b><span>Elo mediu</span></div>
          </div>
        </section>

        <div className="acc-panel-grid" style={{ marginTop: 24 }}>
          <div className="acc-col">
            <section className="acc-card">
              <div className="acc-card-head">
                <h2 className="acc-card-title">Roster</h2>
                <span className="acc-card-count">{members.length}</span>
              </div>
              {members.map((m) => {
                const Icon = ROLE_ICON[m.role];
                return (
                  <div key={m.id} className="enr-slot" data-confirmed={m.status === "active"} style={{ marginBottom: 8 }}>
                    <span className="team-card-avatar" style={{ width: 34, height: 34 }}>
                      <BlgAvatar config={m.avatarConfig} label="" />
                    </span>
                    <span className="enr-slot-main">
                      {m.slug ? (
                        <Link href={`/jucatori/${m.slug}`} className="acc-link"><b>{m.gamertag ?? m.name}</b></Link>
                      ) : (
                        <b>{m.gamertag ?? m.name}</b>
                      )}
                      <span className="enr-slot-role">
                        <Icon size={11} aria-hidden style={{ verticalAlign: "-1px" }} /> {ROLE_LABEL[m.role]}
                        {m.status === "invited" ? " · invitat" : ""}
                      </span>
                    </span>
                    <span className="enr-slot-badges">
                      {m.faceitElo != null && <span className="pl-elo">{m.faceitElo}</span>}
                      {m.faceitLevel != null && <span className={`lvl-badge lvl-${m.faceitLevel}`}>LVL {m.faceitLevel}</span>}
                      {m.discord && <span className="enr-badge" data-on>Discord ✓</span>}
                      {isCaptain && m.id !== player?.id && (
                        <form action={removeMember.bind(null, teamId, m.id)}>
                          <button type="submit" className="acc-btn-ghost acc-btn-sm">Scoate</button>
                        </form>
                      )}
                    </span>
                  </div>
                );
              })}
            </section>

            {isCaptain && <InviteForm teamId={teamId} />}
          </div>

          <div className="acc-col">
            <section className="acc-card">
              <div className="acc-card-head">
                <h2 className="acc-card-title">Turnee jucate</h2>
                {teamTournaments.length > 0
                  ? <span className="acc-card-count">{teamTournaments.length}</span>
                  : <Trophy size={18} aria-hidden />}
              </div>
              {teamTournaments.length === 0 ? (
                <div className="acc-empty-box">
                  <p className="acc-empty">Echipa nu a jucat încă niciun turneu.</p>
                  <Link href="/turnee" className="acc-btn acc-btn-sm">Vezi turneele</Link>
                </div>
              ) : (
                teamTournaments.map((t) => (
                  <div key={t.id} className="acc-row">
                    <span className="acc-row-main">
                      <Link href={`/turnee/${t.slug}`} className="acc-link">{t.name}</Link>
                      <span className="acc-sub"> · {t.gameShort}</span>
                    </span>
                    {t.won && <span style={{ color: "var(--blg-mvp-gold)" }}><Trophy size={13} aria-hidden /> câștigat</span>}
                  </div>
                ))
              )}
            </section>
          </div>
        </div>
      </div>
    </>
  );
}
