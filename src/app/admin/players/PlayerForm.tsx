"use client";
import { useActionState } from "react";
import { Field, SubmitButton, ErrorMsg } from "../ui";
import type { ActionState } from "../../lib/admin/validation";
import type { Player } from "../../lib/db/schema";

export function PlayerForm({
  action, player,
}: {
  action: (prev: ActionState, fd: FormData) => Promise<ActionState>;
  player?: Player;
}) {
  const [state, formAction] = useActionState<ActionState, FormData>(action, {});
  return (
    <form action={formAction} style={{ maxWidth: 520 }}>
      <ErrorMsg state={state} />
      <Field label="Nume" name="name" required defaultValue={player?.name} />
      <Field label="Gamertag" name="gamertag" defaultValue={player?.gamertag ?? ""} />
      <Field label="URL avatar" name="avatarUrl" defaultValue={player?.avatarUrl ?? ""} />
      <Field label="Țară" name="country" defaultValue={player?.country ?? ""} />
      <SubmitButton>{player ? "Salvează" : "Adaugă jucător"}</SubmitButton>
    </form>
  );
}
