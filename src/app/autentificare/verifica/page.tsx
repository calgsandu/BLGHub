import Link from "next/link";
import { VerificationForm } from "../VerificationForm";

export const metadata = { title: "Verifică emailul - BLG Hub", robots: { index: false } };

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string | string[] }>;
}) {
  const params = await searchParams;
  const email = Array.isArray(params.email) ? params.email[0] : params.email;

  return (
    <main className="email-status-page">
      <section className="email-status-card" aria-live="polite">
        <p className="email-status-kicker">CONT BLG HUB</p>
        <h1>Verifică-ți emailul</h1>
        <p>Ți-am trimis un link de confirmare. Deschide-l pentru a activa accesul complet la cont.</p>
        {email ? <VerificationForm email={email} /> : null}
        <Link href="/autentificare?tab=login">Înapoi la autentificare</Link>
      </section>
    </main>
  );
}
