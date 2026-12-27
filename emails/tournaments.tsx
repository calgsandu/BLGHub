import { Text } from "react-email";
import { EmailLayout, InfoPanel, InfoRow } from "./components/EmailLayout";
import { roDateTime } from "../src/app/lib/datetime";
import type { EmailKind, EmailPayloadMap, TournamentEmailPayload } from "../src/app/lib/email/types";

type TournamentKind = Exclude<EmailKind, "welcome" | "newsletter-confirmation" | "contact-received" | "contact-notification" | "team-invitation">;

type TournamentEmailProps<K extends TournamentKind> = {
  kind: K;
  payload: EmailPayloadMap[K];
  siteUrl: string;
};

const copy: Record<TournamentKind, { preview: string; heading: string; body: string; cta: string }> = {
  "registration-submitted": {
    preview: "Înscrierea a fost primită",
    heading: "Înscriere înregistrată",
    body: "Înscrierea ta a ajuns la organizatori și este în curs de verificare.",
    cta: "Vezi turneul",
  },
  "registration-approved": {
    preview: "Înscriere aprobată",
    heading: "Ești în competiție",
    body: "Înscrierea ta a fost aprobată. Urmărește pagina turneului pentru pașii următori.",
    cta: "Vezi turneul",
  },
  "registration-rejected": {
    preview: "Actualizare despre înscriere",
    heading: "Înscriere respinsă",
    body: "Organizatorii au revizuit înscrierea și nu o pot păstra în turneu.",
    cta: "Vezi turneul",
  },
  "registration-waitlisted": {
    preview: "Ai intrat pe lista de așteptare",
    heading: "Loc pe lista de așteptare",
    body: "Înscrierea este validă, iar noi te vom anunța dacă se eliberează un loc.",
    cta: "Vezi turneul",
  },
  "registration-promoted": {
    preview: "Ai primit un loc în turneu",
    heading: "Ai urcat de pe lista de așteptare",
    body: "S-a eliberat un loc, iar înscrierea ta este acum aprobată.",
    cta: "Vezi turneul",
  },
  "checkin-open": {
    preview: "Check-in-ul este deschis",
    heading: "Confirmă prezența la turneu",
    body: "Check-in-ul este deschis. Confirmă prezența înainte de termenul-limită.",
    cta: "Fă check-in",
  },
  "checkin-reminder": {
    preview: "Ultimul reminder pentru check-in",
    heading: "Nu uita să confirmi prezența",
    body: "Check-in-ul se închide în curând. Confirmă acum ca să păstrezi locul.",
    cta: "Fă check-in",
  },
  "checkin-confirmed": {
    preview: "Check-in confirmat",
    heading: "Prezența este confirmată",
    body: "Totul este în regulă. Check-in-ul tău a fost înregistrat.",
    cta: "Vezi turneul",
  },
  "registration-withdrawn": {
    preview: "Retragere confirmată",
    heading: "Înscriere retrasă",
    body: "Am înregistrat retragerea ta din turneu.",
    cta: "Vezi turneul",
  },
};

export function TournamentEmail<K extends TournamentKind>({ kind, payload, siteUrl }: TournamentEmailProps<K>) {
  const content = copy[kind];
  const basePayload = payload as TournamentEmailPayload;
  const checkinUrl = "checkinUrl" in payload ? String(payload.checkinUrl) : undefined;
  const ctaUrl = checkinUrl || basePayload.tournamentUrl;

  return (
    <EmailLayout
      preview={`${content.preview}: ${basePayload.tournamentName}`}
      siteUrl={siteUrl}
      heading={content.heading}
      cta={{ label: content.cta, href: ctaUrl }}
    >
      <Text>Bună, {basePayload.name}.</Text>
      <Text>{content.body}</Text>
      <InfoPanel>
        <InfoRow label="Turneu" value={basePayload.tournamentName} />
        {basePayload.startsAt ? <InfoRow label="Începe" value={roDateTime(basePayload.startsAt)} /> : null}
        {"reason" in payload ? <InfoRow label="Motiv" value={String(payload.reason)} /> : null}
        {"waitlistPosition" in payload ? <InfoRow label="Poziție" value={String(payload.waitlistPosition)} /> : null}
        {"closesAt" in payload ? <InfoRow label="Check-in până la" value={roDateTime(String(payload.closesAt))} /> : null}
      </InfoPanel>
    </EmailLayout>
  );
}
