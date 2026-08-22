import { PartnerForm } from "../PartnerForm";
import { createPartner } from "../actions";

export const metadata = { title: "Partener nou" };
export const dynamic = "force-dynamic";
export default function NewPartner() {
  return <div><h1>Partener nou</h1><PartnerForm action={createPartner} /></div>;
}
