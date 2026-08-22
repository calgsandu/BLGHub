import { GameForm } from "../GameForm";
import { createGame } from "../actions";

export const metadata = { title: "Joc nou" };
export const dynamic = "force-dynamic";
export default function NewGame() {
  return <div><h1>Joc nou</h1><GameForm action={createGame} /></div>;
}
