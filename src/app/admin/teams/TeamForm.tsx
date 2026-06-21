"use client";
import { useActionState } from "react";
import { Field, SubmitButton, ErrorMsg } from "../ui";
import type { ActionState } from "../../lib/admin/validation";
import type { Team } from "../../lib/db/schema";

export function TeamForm({
  action, team,
}: {
  action: (prev: ActionState, fd: FormData) => Promise<ActionState>;
  team?: Team;
}) {
  const [state, formAction] = useActionState<ActionState, FormData>(action, {});
  return (
    <form action={formAction} className="adm-form adm-card adm-card-pad">
      <ErrorMsg state={state} />
      <Field label="Nume" name="name" required defaultValue={team?.name} />
      <Field label="Tag" name="tag" defaultValue={team?.tag ?? ""} />
      <Field label="URL logo" name="logoUrl" defaultValue={team?.logoUrl ?? ""} />
      <div className="adm-form-actions"><SubmitButton>{team ? "Salvează" : "Adaugă echipă"}</SubmitButton></div>
    </form>
  );
}
