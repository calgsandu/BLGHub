import { notFound } from "next/navigation";
import { getGameById } from "../../../lib/db/queries/games";
import { GameForm } from "../GameForm";
import { updateGame } from "../actions";
import { requireAdmin } from "../../../lib/auth/session";
export const dynamic = "force-dynamic";
export default async function EditGame({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const game = await getGameById(Number(id));
  if (!game) notFound();
  return <div><h1>Editează: {game.name}</h1><GameForm action={updateGame.bind(null, game.id)} game={game} /></div>;
}
