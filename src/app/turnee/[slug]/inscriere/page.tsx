import Link from "next/link";
import { PosterHero, pageArt } from "../../../components/PosterHero";
import { notFound, redirect } from "next/navigation";
import { eq, inArray } from "drizzle-orm";
import { db } from "../../../lib/db/index";
import { players, tournaments } from "../../../lib/db/schema";
import type { AvatarConfig } from "../../../lib/avatar";
import { getCurrentUser } from "../../../lib/auth/session";
import { createOrLinkPlayer } from "../../../lib/auth/player";
import { getPlayerByUserId, getMyTeams } from "../../../lib/db/queries/account";
import {
  getEnrollmentForMember, getEnrollmentForUser, rosterMinFor,
} from "../../../lib/db/queries/enrollment";
import { checkEligibility } from "../../../lib/tournament/eligibility";
import { checkinWindow, isCheckinOpen } from "../../../lib/tournament/checkin";
import { SITE_URL } from "../../../lib/site";
import { EnrollmentDashboard, StartEnrollment } from "./EnrollmentClient";
import { EnrollSummary } from "./EnrollSummary";

export const dynamic = "force-dynamic";

// Pagina de înscriere e un formular per utilizator: indexată ar dubla pagina turneului.
export const metadata = { title: "Înscriere", robots: { index: false, follow: true } };

export default async function InscrierePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/autentificare?tab=login&redirect=/turnee/${slug}/inscriere`);

  const [tournament] = await db.select().from(tournaments).where(eq(tournaments.slug, slug));
  if (!tournament) notFound();

  await createOrLinkPlayer(user.id, user.email, user.name ?? user.email);
  const player = await getPlayerByUserId(user.id);
  if (!player) {
    return (
      <div className="ls-wrap">
        <div className="enr-layout">
          <div className="enr-panel enr-blocked">
            <h2 className="enr-h">Profilul tău nu a fost găsit</h2>
            <p>Scrie-ne și îl reparăm.</p>
            <Link href="/contact" className="btn-primary">Contactează-ne<span className="arrow">→</span></Link>
          </div>
        </div>
      </div>
    );
  }

  const enrollment =
    (await getEnrollmentForUser(tournament.id, user.id)) ??
    (await getEnrollmentForMember(tournament.id, user.id));

  if (!enrollment && (tournament.status === "past" || tournament.status === "full")) {
    redirect(`/turnee/${slug}`);
  }

  const myTeams = tournament.mode === "team" ? await getMyTeams(player.id) : [];

  // Avatarele sloturilor, un singur query.
  const slotPlayerIds = enrollment
    ? enrollment.slots.map((s) => s.playerId).filter((x): x is number => x != null)
    : [];
  const avatars = new Map<number, AvatarConfig | null>(
    slotPlayerIds.length > 0
      ? (await db
          .select({ id: players.id, avatarConfig: players.avatarConfig })
          .from(players)
          .where(inArray(players.id, slotPlayerIds))
        ).map((r) => [r.id, r.avatarConfig])
      : [],
  );

  return (
    <>
      <PosterHero art={pageArt("turnee")} title={<Link href={`/turnee/${slug}`}>← {tournament.name}</Link>} titleAs="p">
        <h1 className="ph-headline enr-title">Înscriere</h1>
      </PosterHero>
      <div className="ls-wrap">
        <div className="enr-layout">
          <div className="enr-main">
          {enrollment ? (
            <EnrollmentDashboard
              tournamentId={tournament.id}
              state={enrollment.registration.state}
              rosterMin={rosterMinFor(tournament)}
              canManage={enrollment.registration.userId === user.id}
              canSubmit={enrollment.registration.state === "complete"}
              checkinOpen={isCheckinOpen(tournament, new Date())}
              myToken={enrollment.registration.inviteToken}
              inviteUrl={
                enrollment.registration.inviteToken
                  ? `${SITE_URL}/turnee/${slug}/inscriere/join/${enrollment.registration.inviteToken}`
                  : null
              }
              teamName={enrollment.registration.teamName}
              teamTag={enrollment.registration.teamTag}
              teamLogoUrl={enrollment.registration.teamLogoUrl}
              slots={enrollment.slots.map((s) => ({
                id: s.id,
                role: s.role as "captain" | "player" | "sub",
                nickname: s.nickname,
                faceitNickname: s.faceitNickname,
                faceitElo: s.faceitElo,
                faceitLevel: s.faceitLevel,
                discord: s.discord,
                confirmed: !!s.confirmedAt,
                isMe: s.userId === user.id,
                avatarConfig: s.playerId != null ? (avatars.get(s.playerId) ?? null) : null,
              }))}
            />
          ) : (
            <StartEnrollment
              tournamentId={tournament.id}
              mode={tournament.mode}
              myTeams={myTeams}
              playerLabel={player.gamertag ?? player.name}
              ineligible={checkEligibility(tournament, player)}
            />
          )}
          </div>
          <EnrollSummary slug={slug} checkin={checkinWindow(tournament)} />
        </div>
      </div>
    </>
  );
}
