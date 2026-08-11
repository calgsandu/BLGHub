import { Text } from "react-email";
import { EmailLayout } from "./components/EmailLayout";
import type { EmailPayloadMap } from "../src/app/lib/email/types";

export function NewsletterConfirmationEmail({
  payload,
  siteUrl,
}: {
  payload: EmailPayloadMap["newsletter-confirmation"];
  siteUrl: string;
}) {
  return (
    <EmailLayout
      preview="Confirmă abonarea la noutățile BLG Hub"
      siteUrl={siteUrl}
      heading="Un singur pas până la noutățile BLG Hub"
      cta={{ label: "Confirmă abonarea", href: payload.confirmationUrl }}
    >
      <Text>Confirmă adresa ca să primești noutăți despre turnee, comunitate și evenimente.</Text>
      <Text>Dacă nu ai cerut abonarea, poți ignora acest mesaj.</Text>
    </EmailLayout>
  );
}
