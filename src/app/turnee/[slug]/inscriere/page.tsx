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
import { isCheckinOpen } from "../../../lib/tournament/checkin";
import { SITE_URL } from "../../../lib/site";
import { EnrollmentDashboard, StartEnrollment } from "./EnrollmentClient";

export const dynamic = "force-dynamic";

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
        <p style={{ color: "var(--fg-3)" }}>Profilul tău nu a fost găsit. Contactează adminul.</p>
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
      <section className="page-hero" style={{ paddingBottom: 20 }}>
        <h1>Înscriere <span className="accent">{tournament.name}</span></h1>
      </section>
      <div className="ls-wrap">
        <section className="ls-section">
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
        </section>
      </div>
    </>
  );
}
