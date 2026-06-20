import { getActiveTournaments } from "../lib/db/queries/tournaments";
import { RegisterForm } from "./RegisterForm";

export const dynamic = "force-dynamic";

export const metadata = { title: "Înscrie-te — BLG Hub" };

export default async function InregistrarePage() {
  const tournaments = await getActiveTournaments();
  return (
    <>
      <section className="page-hero">
        <div className="arena-grid" />
        <h1>Înscrie <span className="accent">echipa</span></h1>
        <p>Alege turneul, completează formularul, primești confirmarea pe Discord în 10 minute.</p>
      </section>

      <div className="ls-wrap">
        <section className="ls-section">
          <RegisterForm tournaments={tournaments} />
        </section>
      </div>
    </>
  );
}
