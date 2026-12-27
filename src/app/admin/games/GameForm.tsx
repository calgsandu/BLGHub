"use client";
import { Field, SubmitButton, ErrorMsg } from "../ui";
import { ImageUpload } from "../../components/ImageUpload";
import type { ActionState } from "../../lib/admin/validation";
import type { Game } from "../../lib/db/schema";
import { useFormAction } from "../../lib/use-form-action";

export function GameForm({
  action, game,
}: {
  action: (prev: ActionState, fd: FormData) => Promise<ActionState>;
  game?: Game;
}) {
  const [state, form, pending] = useFormAction<ActionState>(action, {});
  return (
    <form {...form} className="adm-form adm-card adm-card-pad">
      <ErrorMsg state={state} />
      <Field label="Nume" name="name" required defaultValue={game?.name} />
      <Field label="Abreviere" name="short" required defaultValue={game?.short} />
      <Field label="Slug (opțional)" name="slug" defaultValue={game?.slug} placeholder="se generează din nume" />
      <Field label="Tag" name="tag" defaultValue={game?.tag} placeholder="FPS / MOBA / …" />
      <Field label="Steam App ID" name="steamAppId" type="number" defaultValue={game?.steamAppId ?? ""} />
      <div className="adm-field">
        <label>Imagine</label>
        <ImageUpload name="imageUrl" folder="games" defaultValue={game?.imageUrl} />
      </div>
      <Field label="Tint (hex)" name="tint" defaultValue={game?.tint} placeholder="#F8C9D4" />
      <Field label="Pos Y" name="posY" defaultValue={game?.posY} placeholder="20%" />
      <label className="adm-check">
        <input type="checkbox" name="live" defaultChecked={game?.live} /> Live acum
      </label>
      <div className="adm-form-actions"><SubmitButton pending={pending}>{game ? "Salvează" : "Adaugă joc"}</SubmitButton></div>
    </form>
  );
}
