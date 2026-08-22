import { PlayerForm } from "../PlayerForm";
import { createPlayer } from "../actions";

export const metadata = { title: "Jucător nou" };
export const dynamic = "force-dynamic";
export default function NewPlayer() {
  return <div><h1>Jucător nou</h1><PlayerForm action={createPlayer} /></div>;
}
