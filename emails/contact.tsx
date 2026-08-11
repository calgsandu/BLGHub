import { Text } from "react-email";
import { EmailLayout, InfoPanel, InfoRow } from "./components/EmailLayout";
import type { EmailPayloadMap } from "../src/app/lib/email/types";

export function ContactReceivedEmail({
  payload,
  siteUrl,
}: {
  payload: EmailPayloadMap["contact-received"];
  siteUrl: string;
}) {
  return (
    <EmailLayout preview="Am primit mesajul tău" siteUrl={siteUrl} heading={`Mulțumim, ${payload.name}`}>
      <Text>Am primit mesajul tău despre „{payload.topic}”.</Text>
      <Text>Echipa BLG Hub îl va citi și îți va răspunde cât mai curând.</Text>
    </EmailLayout>
  );
}

export function ContactNotificationEmail({
  payload,
  siteUrl,
}: {
  payload: EmailPayloadMap["contact-notification"];
  siteUrl: string;
}) {
  return (
    <EmailLayout preview={`Mesaj nou de la ${payload.name}`} siteUrl={siteUrl} heading="Mesaj nou din formularul de contact">
      <InfoPanel>
        <InfoRow label="De la" value={<>{payload.name} · {payload.email}</>} />
        <InfoRow label="Subiect" value={payload.topic} />
      </InfoPanel>
      <Text style={{ whiteSpace: "pre-wrap", marginTop: "18px" }}>{payload.message}</Text>
    </EmailLayout>
  );
}
