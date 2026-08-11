import { notFound } from "next/navigation";
import { getRosterMemberById } from "../../../lib/db/queries/roster";
import { RosterForm } from "../RosterForm";
import { updateRosterMember } from "../actions";
export const dynamic = "force-dynamic";
export default async function EditRosterMember({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const member = await getRosterMemberById(Number(id));
  if (!member) notFound();
  return <div><h1>Editează: {member.handle}</h1><RosterForm action={updateRosterMember.bind(null, member.id)} member={member} /></div>;
}
