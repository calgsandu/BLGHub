import { PostForm } from "../PostForm";
import { createPost } from "../actions";
import { getGames } from "../../../lib/db/queries/games";
import { requireAdmin } from "../../../lib/auth/session";

export const metadata = { title: "Articol nou" };
export const dynamic = "force-dynamic";
export default async function NewPost() {
  await requireAdmin();
  const games = await getGames();
  return <div><h1>Articol nou</h1><PostForm action={createPost} games={games} /></div>;
}
