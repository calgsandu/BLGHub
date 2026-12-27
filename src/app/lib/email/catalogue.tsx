import type { ReactElement } from "react";
import { WelcomeEmail } from "../../../../emails/account";
import { ContactNotificationEmail, ContactReceivedEmail } from "../../../../emails/contact";
import { NewsletterConfirmationEmail } from "../../../../emails/newsletter";
import { TeamInvitationEmail } from "../../../../emails/teams";
import { TournamentEmail } from "../../../../emails/tournaments";
import { roDateTime } from "../datetime";
import type { EmailConfig } from "./config";
import type { EmailKind, EmailPayloadMap } from "./types";

export type EmailMessage = {
  subject: string;
  react: ReactElement;
  text: string;
};

export function buildEmailMessage<K extends EmailKind>(
  kind: K,
  payload: EmailPayloadMap[K],
  config: EmailConfig,
): EmailMessage;
export function buildEmailMessage(
  kind: EmailKind,
  payload: EmailPayloadMap[EmailKind],
  config: EmailConfig,
): EmailMessage {
  switch (kind) {
    case "welcome": {
      const data = payload as EmailPayloadMap["welcome"];
      return {
        subject: "Bine ai venit la BLG Hub",
        react: <WelcomeEmail payload={data} siteUrl={config.siteUrl} />,
        text: `Bine ai venit, ${data.name}. Deschide contul: ${data.accountUrl}`,
      };
    }
    case "newsletter-confirmation": {
      const data = payload as EmailPayloadMap["newsletter-confirmation"];
      return {
        subject: "Confirmă abonarea la BLG Hub",
        react: <NewsletterConfirmationEmail payload={data} siteUrl={config.siteUrl} />,
        text: `Confirmă abonarea la BLG Hub: ${data.confirmationUrl}`,
      };
    }
    case "contact-received": {
      const data = payload as EmailPayloadMap["contact-received"];
      return {
        subject: "Am primit mesajul tău",
        react: <ContactReceivedEmail payload={data} siteUrl={config.siteUrl} />,
        text: `Mulțumim, ${data.name}. Am primit mesajul tău despre „${data.topic}”.`,
      };
    }
    case "contact-notification": {
      const data = payload as EmailPayloadMap["contact-notification"];
      return {
        subject: `[Contact BLG Hub] ${data.topic}`,
        react: <ContactNotificationEmail payload={data} siteUrl={config.siteUrl} />,
        text: `Mesaj de la ${data.name} <${data.email}>\nSubiect: ${data.topic}\n\n${data.message}`,
      };
    }
    case "team-invitation": {
      const data = payload as EmailPayloadMap["team-invitation"];
      return {
        subject: `Invitație în echipa ${data.teamName}`,
        react: <TeamInvitationEmail payload={data} siteUrl={config.siteUrl} />,
        text: `${data.name}, ai fost invitat în echipa ${data.teamName}. Vezi invitația: ${data.teamsUrl}`,
      };
    }
    case "registration-submitted":
    case "registration-approved":
    case "registration-promoted":
    case "checkin-confirmed":
    case "registration-withdrawn": {
      const data = payload as EmailPayloadMap[typeof kind];
      const subjects = {
        "registration-submitted": "Înscrierea ta a fost primită",
        "registration-approved": "Înscriere aprobată",
        "registration-promoted": "Ai primit un loc în turneu",
        "checkin-confirmed": "Check-in confirmat",
        "registration-withdrawn": "Retragere confirmată",
      } as const;
      return {
        subject: `${subjects[kind]}, ${data.tournamentName}`,
        react: <TournamentEmail kind={kind} payload={data} siteUrl={config.siteUrl} />,
        text: `${subjects[kind]} pentru ${data.tournamentName}. ${data.tournamentUrl}`,
      };
    }
    case "registration-rejected": {
      const data = payload as EmailPayloadMap["registration-rejected"];
      return {
        subject: `Actualizare înscriere, ${data.tournamentName}`,
        react: <TournamentEmail kind={kind} payload={data} siteUrl={config.siteUrl} />,
        text: `Înscrierea la ${data.tournamentName} a fost respinsă. Motiv: ${data.reason}. ${data.tournamentUrl}`,
      };
    }
    case "registration-waitlisted": {
      const data = payload as EmailPayloadMap["registration-waitlisted"];
      return {
        subject: `Lista de așteptare, ${data.tournamentName}`,
        react: <TournamentEmail kind={kind} payload={data} siteUrl={config.siteUrl} />,
        text: `Ești pe poziția ${data.waitlistPosition} pentru ${data.tournamentName}. ${data.tournamentUrl}`,
      };
    }
    case "checkin-open":
    case "checkin-reminder": {
      const data = payload as EmailPayloadMap[typeof kind];
      const label = kind === "checkin-open" ? "Check-in deschis" : "Reminder check-in";
      return {
        subject: `${label}, ${data.tournamentName}`,
        react: <TournamentEmail kind={kind} payload={data} siteUrl={config.siteUrl} />,
        text: `${label} pentru ${data.tournamentName}. Confirmă până ${roDateTime(data.closesAt)}: ${data.checkinUrl}`,
      };
    }
    default: {
      const exhaustive: never = kind;
      throw new Error(`Unsupported email kind: ${exhaustive}`);
    }
  }
}
