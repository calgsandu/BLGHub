import Link from "next/link";
import { LoginForm } from "./LoginForm";

export const metadata = { title: "Autentificare — BLG Hub" };

export default function AutentificarePage() {
  return (
    <>
      <section className="page-hero" style={{ paddingBottom: 20 }}>
        <div className="arena-grid" />
        <h1>Bine ai <span className="accent">revenit</span></h1>
        <p>Intră în cont ca să-ți vezi participările, scorurile și recompensele.</p>
      </section>

      <div className="ls-wrap">
        <section className="ls-section">
          <LoginForm />
          <p style={{ textAlign: "center", marginTop: 24, color: "var(--fg-3)" }}>
            Nu ai cont încă? <Link href="/inregistrare" style={{ color: "var(--blg-purple-300)" }}>Înscrie-ți echipa →</Link>
          </p>
        </section>
      </div>
    </>
  );
}
