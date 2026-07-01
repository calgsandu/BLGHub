import { TeamReveal } from "../components/TeamReveal";

export const metadata = { title: "Echipă - BLG Hub" };

export default function EchipaPage() {
  return (
    <>
      <section className="page-hero">
        <h1>Echipa <span className="accent">BLG Hub</span></h1>
        <p>Roster-ul oficial BLG Hub.</p>
      </section>

      <div className="ls-wrap">
        <section className="ls-section">
          <TeamReveal />
        </section>
      </div>
    </>
  );
}
