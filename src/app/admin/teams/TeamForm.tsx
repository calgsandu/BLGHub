"use client";
import { Field, SubmitButton, ErrorMsg } from "../ui";
import { ImageUpload } from "../../components/ImageUpload";
import type { ActionState } from "../../lib/admin/validation";
import type { Team } from "../../lib/db/schema";
import { useFormAction } from "../../lib/use-form-action";

export function TeamForm({
  action, team,
}: {
  action: (prev: ActionState, fd: FormData) => Promise<ActionState>;
  team?: Team;
}) {
  const [state, form, pending] = useFormAction<ActionState>(action, {});
  return (
    <form {...form} className="adm-form adm-card adm-card-pad">
      <ErrorMsg state={state} />
      <Field label="Nume" name="name" required defaultValue={team?.name} />
      <Field label="Tag" name="tag" defaultValue={team?.tag ?? ""} />
      <div className="adm-field">
        <label>Logo</label>
        <ImageUpload name="logoUrl" folder="teams" defaultValue={team?.logoUrl} />
      </div>
      <div className="adm-form-actions"><SubmitButton pending={pending}>{team ? "Salvează" : "Adaugă echipă"}</SubmitButton></div>
    </form>
  );
}
