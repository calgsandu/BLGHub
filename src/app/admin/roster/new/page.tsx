import { RosterForm } from "../RosterForm";
import { createRosterMember } from "../actions";
import { requireAdmin } from "../../../lib/auth/session";

export const metadata = { title: "Membru nou" };
export const dynamic = "force-dynamic";
export default async function NewRosterMember() {
  await requireAdmin();
  return <div><h1>Membru nou</h1><RosterForm action={createRosterMember} /></div>;
}
