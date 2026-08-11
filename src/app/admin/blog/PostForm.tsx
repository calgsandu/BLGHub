"use client";
import { useActionState } from "react";
import { Field, SubmitButton, ErrorMsg } from "../ui";
import { ImageUpload } from "../../components/ImageUpload";
import type { ActionState } from "../../lib/admin/validation";
import type { Post, Game } from "../../lib/db/schema";

function toLocalInput(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function PostForm({
  action, post, games,
}: {
  action: (prev: ActionState, fd: FormData) => Promise<ActionState>;
  post?: Post;
  games: Game[];
}) {
  const [state, formAction] = useActionState<ActionState, FormData>(action, {});
  return (
    <form action={formAction} className="adm-form adm-card adm-card-pad">
      <ErrorMsg state={state} />
      <Field label="Titlu" name="title" required defaultValue={post?.title} />
      <Field label="Slug (opțional)" name="slug" defaultValue={post?.slug} placeholder="se generează din titlu" />
      <Field label="Tag" name="tag" defaultValue={post?.tag ?? "RECAP"} placeholder="RECAP / ECHIPĂ / COMUNICAT" />
      <div className="adm-field">
        <label htmlFor="gameSlug">Joc</label>
        <select id="gameSlug" name="gameSlug" defaultValue={post?.gameSlug ?? ""}>
          <option value="">— fără joc —</option>
          {games.map((g) => (<option key={g.id} value={g.slug}>{g.name}</option>))}
        </select>
      </div>
      <div className="adm-field">
        <label htmlFor="excerpt">Rezumat</label>
        <textarea id="excerpt" name="excerpt" rows={3} required defaultValue={post?.excerpt} />
      </div>
      <div className="adm-field">
        <label htmlFor="body">Conținut (paragrafe separate prin linie goală)</label>
        <textarea id="body" name="body" rows={12} required defaultValue={post?.body} />
      </div>
      <div className="adm-field">
        <label>Imagine (opțional — altfel se folosește arta jocului)</label>
        <ImageUpload name="imageUrl" folder="blog" defaultValue={post?.imageUrl} />
      </div>
      <Field label="Minute de citit" name="readMinutes" type="number" defaultValue={post?.readMinutes ?? ""} />
      <Field
        label="Data publicării"
        name="publishedAt"
        type="datetime-local"
        defaultValue={post ? toLocalInput(post.publishedAt) : toLocalInput(new Date())}
      />
      <div className="adm-form-actions"><SubmitButton>{post ? "Salvează" : "Publică articolul"}</SubmitButton></div>
    </form>
  );
}
