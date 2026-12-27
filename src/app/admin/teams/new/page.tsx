import { TeamForm } from "../TeamForm";
import { createTeam } from "../actions";
import { requireAdmin } from "../../../lib/auth/session";

export const metadata = { title: "Echipă nouă" };
export const dynamic = "force-dynamic";
export default async function NewTeam() {
  await requireAdmin();
  return <div><h1>Echipă nouă</h1><TeamForm action={createTeam} /></div>;
}
