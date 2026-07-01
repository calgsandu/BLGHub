import { notFound, redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "../../../lib/db/index";
import { tournaments } from "../../../lib/db/schema";
import { getCurrentUser } from "../../../lib/auth/session";
import { createOrLinkPlayer } from "../../../lib/auth/player";
import { getPlayerByUserId, getMyTeams } from "../../../lib/db/queries/account";
import { EnrollForm } from "./EnrollForm";

export const dynamic = "force-dynamic";

export default async function InscrierePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/autentificare?tab=login&redirect=/turnee/${slug}/inscriere`);

  const [tournament] = await db.select().from(tournaments).where(eq(tournaments.slug, slug));
  if (!tournament) notFound();
  if (tournament.status === "past" || tournament.status === "full") {
    redirect(`/turnee/${slug}`);
  }

  await createOrLinkPlayer(user.id, user.email, user.name ?? user.email);
  const player = await getPlayerByUserId(user.id);
  const myTeams = player && tournament.mode === "team" ? await getMyTeams(player.id) : [];

  return (
    <>
      <section className="page-hero" style={{ paddingBottom: 20 }}>
        <h1>Înscrie-te la <span className="accent">{tournament.name}</span></h1>
      </section>
      <div className="ls-wrap">
        <section className="ls-section">
          <EnrollForm tournament={tournament} player={player} myTeams={myTeams} />
        </section>
      </div>
    </>
  );
}
