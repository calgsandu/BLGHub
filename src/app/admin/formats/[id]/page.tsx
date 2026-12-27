import { notFound } from "next/navigation";
import { getFormatById } from "../../../lib/db/queries/formats";
import { FormatForm } from "../FormatForm";
import { updateFormat } from "../actions";
import { requireAdmin } from "../../../lib/auth/session";
export const dynamic = "force-dynamic";
export default async function EditFormat({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const format = await getFormatById(Number(id));
  if (!format) notFound();
  return <div><h1>Editează: {format.name}</h1><FormatForm action={updateFormat.bind(null, format.id)} format={format} /></div>;
}
