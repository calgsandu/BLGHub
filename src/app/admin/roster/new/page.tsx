import { RosterForm } from "../RosterForm";
import { createRosterMember } from "../actions";

export const metadata = { title: "Membru nou" };
export const dynamic = "force-dynamic";
export default function NewRosterMember() {
  return <div><h1>Membru nou</h1><RosterForm action={createRosterMember} /></div>;
}
