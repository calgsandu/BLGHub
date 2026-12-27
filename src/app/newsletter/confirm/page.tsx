import Link from "next/link";
import { confirmNewsletterAction } from "../actions";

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
  searchParams: Promise<{ token?: string | string[]; status?: string | string[] }>;
}) {
  const { token, status } = await searchParams;

  // Un buton, nu confirmare la simpla deschidere: filtrele de email deschid singure
  // linkurile din mesaje și ar abona oameni care n-au cerut asta.
  if (typeof token === "string") {
    return (
      <div className="email-status-page">
        <section className="email-status-card">
          <h1>Mai e un pas</h1>
          <p>Confirmă că vrei noutățile BLG Hub pe email.</p>
          <form action={confirmNewsletterAction}>
            <input type="hidden" name="token" value={token} />
            <button type="submit" className="btn-primary">Confirmă abonarea</button>
          </form>
        </section>
      </div>
    );
  }

  const message = (Object.keys(copy) as ConfirmationStatus[]).includes(status as ConfirmationStatus)
    ? copy[status as ConfirmationStatus]
    : copy.invalid;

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
