import { GameForm } from "../GameForm";
import { createGame } from "../actions";
import { requireAdmin } from "../../../lib/auth/session";

export const metadata = { title: "Joc nou" };
export const dynamic = "force-dynamic";
export default async function NewGame() {
  await requireAdmin();
  return <div><h1>Joc nou</h1><GameForm action={createGame} /></div>;
}
