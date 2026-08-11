import { TeamReveal } from "../components/TeamReveal";
import { getRosterPlayers } from "../lib/db/queries/roster";

export const dynamic = "force-dynamic";

export const metadata = { title: "Echipă - BLG Hub" };

export default async function EchipaPage() {
  const roster = await getRosterPlayers();
  return (
    <>
      <section className="page-hero">
        <h1>Echipa <span className="accent">BLG Hub</span></h1>
        <p>Roster-ul oficial BLG Hub.</p>
      </section>

      <div className="ls-wrap">
        <section className="ls-section">
          <TeamReveal players={roster} />
        </section>
      </div>
    </>
  );
}
