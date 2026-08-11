import { Text } from "react-email";
import { EmailLayout } from "./components/EmailLayout";
import type { EmailPayloadMap } from "../src/app/lib/email/types";

export function TeamInvitationEmail({
  payload,
  siteUrl,
}: {
  payload: EmailPayloadMap["team-invitation"];
  siteUrl: string;
}) {
  return (
    <EmailLayout
      preview={`Invitație în echipa ${payload.teamName}`}
      siteUrl={siteUrl}
      heading={`${payload.name}, ai primit o invitație`}
      cta={{ label: "Vezi invitația", href: payload.teamsUrl }}
    >
      <Text>Ai fost invitat să intri în echipa <strong>{payload.teamName}</strong> pe BLG Hub.</Text>
      <Text>Deschide contul pentru a accepta invitația sau pentru a o refuza.</Text>
    </EmailLayout>
  );
}
