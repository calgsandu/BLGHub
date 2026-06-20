import { notFound } from "next/navigation";
import { getPlayerById } from "../../../lib/db/queries/players";
import { PlayerForm } from "../PlayerForm";
import { updatePlayer } from "../actions";
export const dynamic = "force-dynamic";
export default async function EditPlayer({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const player = await getPlayerById(Number(id));
  if (!player) notFound();
  return <div><h1>Editează: {player.name}</h1><PlayerForm action={updatePlayer.bind(null, player.id)} player={player} /></div>;
}
