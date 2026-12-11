import Link from "next/link";
import { confirmNewsletterSubscription } from "../../lib/email/newsletter";

export const metadata = {
  title: "Confirmare abonare",
  robots: { index: false, follow: false },
};

type ConfirmationStatus = "confirmed" | "already-confirmed" | "invalid" | "expired" | "unavailable";

const copy: Record<ConfirmationStatus, { title: string; body: string }> = {
  confirmed: {
    title: "Abonare confirmată",
    body: "Ești pe listă. De acum vei primi noutățile importante de la BLG Hub.",
  },
  "already-confirmed": {
    title: "Abonarea este deja activă",
    body: "Adresa ta era deja confirmată. Nu mai trebuie să faci nimic.",
  },
  expired: {
    title: "Link expirat",
    body: "Cere un link nou din formularul de abonare de pe pagina principală.",
  },
  invalid: {
    title: "Link invalid",
    body: "Linkul nu poate fi folosit. Verifică dacă ai deschis mesajul corect.",
  },
  unavailable: {
    title: "Confirmare indisponibilă",
    body: "Serviciul de email nu răspunde momentan. Încearcă din nou puțin mai târziu.",
  },
};

export default async function NewsletterConfirmationPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const params = await searchParams;
  const token = Array.isArray(params.token) ? params.token[0] : params.token;
  let status: ConfirmationStatus = "invalid";

  if (token) {
    try {
      status = (await confirmNewsletterSubscription(token)).status;
    } catch {
      status = "unavailable";
    }
  }

  const message = copy[status];

  return (
    <div className="email-status-page">
      <section className="email-status-card" aria-live="polite">
        <h1>{message.title}</h1>
        <p>{message.body}</p>
        <Link href="/" className="btn-primary">Înapoi la pagina principală</Link>
      </section>
    </div>
  );
}
