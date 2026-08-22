import { TeamForm } from "../TeamForm";
import { createTeam } from "../actions";

export const metadata = { title: "Echipă nouă" };
export const dynamic = "force-dynamic";
export default function NewTeam() {
  return <div><h1>Echipă nouă</h1><TeamForm action={createTeam} /></div>;
}
