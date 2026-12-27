import { notFound } from "next/navigation";
import { getPartnerById } from "../../../lib/db/queries/partners";
import { PartnerForm } from "../PartnerForm";
import { updatePartner } from "../actions";
import { requireAdmin } from "../../../lib/auth/session";
export const dynamic = "force-dynamic";
export default async function EditPartner({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const partner = await getPartnerById(Number(id));
  if (!partner) notFound();
  return <div><h1>Editează: {partner.name}</h1><PartnerForm action={updatePartner.bind(null, partner.id)} partner={partner} /></div>;
}
