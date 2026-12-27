"use client";
import { Field, SubmitButton, ErrorMsg } from "../ui";
import { ImageUpload } from "../../components/ImageUpload";
import type { ActionState } from "../../lib/admin/validation";
import type { Player } from "../../lib/db/schema";
import { useFormAction } from "../../lib/use-form-action";

export function PlayerForm({
  action, player,
}: {
  action: (prev: ActionState, fd: FormData) => Promise<ActionState>;
  player?: Player;
}) {
  const [state, form, pending] = useFormAction<ActionState>(action, {});
  return (
    <form {...form} className="adm-form adm-card adm-card-pad">
      <ErrorMsg state={state} />
      <Field label="Nume" name="name" required defaultValue={player?.name} />
      <Field label="Gamertag" name="gamertag" defaultValue={player?.gamertag ?? ""} />
      <div className="adm-field">
        <label>Avatar</label>
        <ImageUpload name="avatarUrl" folder="players" defaultValue={player?.avatarUrl} />
      </div>
      <Field label="Țară" name="country" defaultValue={player?.country ?? ""} />
      <Field
        label="Nickname FACEIT"
        name="faceitNickname"
        defaultValue={player?.faceitNickname ?? ""}
        placeholder="ex. s1mple"
      />
      <Field
        label="User ID cont (Neon Auth, opțional)"
        name="userId"
        defaultValue={player?.userId ?? ""}
        placeholder="ex. abc123 (din dashboard Neon Auth)"
      />
      <div className="adm-form-actions"><SubmitButton pending={pending}>{player ? "Salvează" : "Adaugă jucător"}</SubmitButton></div>
    </form>
  );
}
