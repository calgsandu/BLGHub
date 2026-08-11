import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { FaceitMark } from "../../../../../components/BrandMarks";
import { getCurrentUser } from "../../../../../lib/auth/session";
import { createOrLinkPlayer } from "../../../../../lib/auth/player";
import { getPlayerByUserId } from "../../../../../lib/db/queries/account";
import { getEnrollmentByToken } from "../../../../../lib/db/queries/enrollment";
import { checkEligibility } from "../../../../../lib/tournament/eligibility";
import { JoinConfirm } from "./JoinConfirm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Invitație în roster - BLG Hub", robots: { index: false } };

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

  return (
    <>
      <section className="page-hero" style={{ paddingBottom: 20 }}>
        <h1>Invitație: <span className="accent">{view.registration.teamName ?? view.tournament.name}</span></h1>
      </section>
      <div className="ls-wrap">
        <section className="ls-section">
          <div className="form-card" style={{ maxWidth: 560 }}>
            <p style={{ marginTop: 0, fontSize: 14, color: "var(--fg-2)" }}>
              <strong>{view.registration.captainName}</strong> te invită în rosterul{" "}
              {view.registration.teamName ? <strong>{view.registration.teamName}</strong> : "echipei"} pentru{" "}
              <Link href={`/turnee/${slug}`} style={{ color: "var(--blg-purple-300)" }}>
                {view.tournament.name}
              </Link>
              . {confirmedCount} {confirmedCount === 1 ? "loc confirmat" : "locuri confirmate"} până acum.
            </p>
            {locked ? (
              <div className="reg-error">Rosterul a fost trimis deja — nu mai pot intra jucători noi.</div>
            ) : ineligible ? (
              <>
                <div className="reg-error">{ineligible}</div>
                <Link href="/cont?tab=conturi" className="btn-primary btn-faceit" style={{ display: "inline-flex" }}>
                  <FaceitMark />
                  Leagă contul FACEIT
                </Link>
              </>
            ) : (
              <JoinConfirm
                token={token}
                slug={slug}
                playerLabel={player?.gamertag ?? player?.name ?? user.email}
                faceitLinked={!!player?.faceitId}
                discordLinked={!!player?.discord}
              />
            )}
          </div>
        </section>
      </div>
    </>
  );
}
