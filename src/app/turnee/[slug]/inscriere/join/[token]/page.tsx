import Link from "next/link";
import { PosterHero, pageArt } from "../../../../../components/PosterHero";
import { notFound, redirect } from "next/navigation";
import { FaceitMark } from "../../../../../components/BrandMarks";
import { getCurrentUser } from "../../../../../lib/auth/session";
import { createOrLinkPlayer } from "../../../../../lib/auth/player";
import { getPlayerByUserId } from "../../../../../lib/db/queries/account";
import { getEnrollmentByToken } from "../../../../../lib/db/queries/enrollment";
import { checkEligibility } from "../../../../../lib/tournament/eligibility";
import { checkinWindow } from "../../../../../lib/tournament/checkin";
import { TeamBadge } from "../../../../../components/TeamBadge";
import { EnrollSummary } from "../../EnrollSummary";
import { JoinConfirm } from "./JoinConfirm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Invitație în roster", robots: { index: false } };

export default async function JoinPage({
  params,
}: {
  params: Promise<{ slug: string; token: string }>;
}) {
  const { slug, token } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/autentificare?tab=login&redirect=/turnee/${slug}/inscriere/join/${token}`);

  const view = await getEnrollmentByToken(token);
  if (!view || view.tournament.slug !== slug) notFound();

  await createOrLinkPlayer(user.id, user.email, user.name ?? user.email);
  const player = await getPlayerByUserId(user.id);

  const alreadyIn = view.slots.some((s) => s.userId === user.id && s.confirmedAt);
  if (alreadyIn) redirect(`/turnee/${slug}/inscriere`);

  const locked = !["draft", "complete"].includes(view.registration.state);
  const ineligible = player ? checkEligibility(view.tournament, player) : null;
  const confirmedCount = view.slots.filter((s) => s.confirmedAt).length;

  const teamName = view.registration.teamName ?? "Echipa";

  return (
    <>
      <PosterHero art={pageArt("turnee")} title={<Link href={`/turnee/${slug}`}>← {view.tournament.name}</Link>} titleAs="p">
        <h1 className="ph-headline enr-title">Invitație</h1>
      </PosterHero>
      <div className="ls-wrap">
        <div className="enr-layout">
          <div className="enr-main">
            <div className="enr-panel enr-join">
              <div className="enr-team-head">
                <TeamBadge name={teamName} tag={view.registration.teamTag} logoUrl={view.registration.teamLogoUrl} size={64} />
                <span className="enr-team-name">
                  <b>{teamName}</b>
                  {view.registration.teamTag && <span className="team-tag">[{view.registration.teamTag}]</span>}
                </span>
              </div>
              <p className="enr-join-text">
                <strong>{view.registration.captainName}</strong> te invită în roster.{" "}
                {confirmedCount} {confirmedCount === 1 ? "loc confirmat" : "locuri confirmate"} până acum.
              </p>
              {locked ? (
                <div className="reg-error">Rosterul a fost trimis deja, nu mai pot intra jucători noi.</div>
              ) : ineligible ? (
                <>
                  <div className="reg-error">{ineligible}</div>
                  <Link href="/cont?tab=conturi" className="btn-primary btn-faceit">
                    <FaceitMark />
                    Leagă contul FACEIT
                  </Link>
                </>
              ) : (
                <JoinConfirm
                  token={token}
                  slug={slug}
                  playerLabel={player?.gamertag ?? player?.name ?? user.email}
                />
              )}
            </div>
          </div>
          <EnrollSummary slug={slug} checkin={checkinWindow(view.tournament)} />
        </div>
      </div>
    </>
  );
}
