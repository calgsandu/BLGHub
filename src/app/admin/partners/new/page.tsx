import { PartnerForm } from "../PartnerForm";
import { createPartner } from "../actions";
import { requireAdmin } from "../../../lib/auth/session";

export const metadata = { title: "Partener nou" };
export const dynamic = "force-dynamic";
export default async function NewPartner() {
  await requireAdmin();
  return <div><h1>Partener nou</h1><PartnerForm action={createPartner} /></div>;
}
