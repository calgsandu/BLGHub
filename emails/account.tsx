import { Text } from "react-email";
import { EmailLayout } from "./components/EmailLayout";
import type { EmailPayloadMap } from "../src/app/lib/email/types";

export function WelcomeEmail({ payload, siteUrl }: { payload: EmailPayloadMap["welcome"]; siteUrl: string }) {
  return (
    <EmailLayout
      preview="Contul tău BLG Hub este pregătit"
      siteUrl={siteUrl}
      heading={`Bine ai venit, ${payload.name}`}
      cta={{ label: "Deschide contul", href: payload.accountUrl }}
    >
      <Text>Ai acum locul tău în comunitatea BLG Hub.</Text>
      <Text>Completează profilul, formează o echipă și înscrie-te la următorul turneu.</Text>
    </EmailLayout>
  );
}
