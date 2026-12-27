import { notFound } from "next/navigation";
import { getPostById } from "../../../lib/db/queries/posts";
import { getGames } from "../../../lib/db/queries/games";
import { PostForm } from "../PostForm";
import { updatePost } from "../actions";
import { requireAdmin } from "../../../lib/auth/session";
export const dynamic = "force-dynamic";
export default async function EditPost({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const [post, games] = await Promise.all([getPostById(Number(id)), getGames()]);
  if (!post) notFound();
  return <div><h1>Editează: {post.title}</h1><PostForm action={updatePost.bind(null, post.id)} post={post} games={games} /></div>;
}
