import { PlayerForm } from "../PlayerForm";
import { createPlayer } from "../actions";
import { requireAdmin } from "../../../lib/auth/session";

export const metadata = { title: "Jucător nou" };
export const dynamic = "force-dynamic";
export default async function NewPlayer() {
  await requireAdmin();
  return <div><h1>Jucător nou</h1><PlayerForm action={createPlayer} /></div>;
}
