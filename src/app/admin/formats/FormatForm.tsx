"use client";
import { useActionState } from "react";
import { Field, SubmitButton, ErrorMsg } from "../ui";
import type { ActionState } from "../../lib/admin/validation";
import type { TournamentFormat } from "../../lib/db/schema";

const KINDS = [
  { value: "single_elim", label: "Single Elimination" },
  { value: "double_elim", label: "Double Elimination" },
  { value: "round_robin", label: "Round Robin" },
  { value: "groups_ko", label: "Grupe + KO" },
  { value: "swiss", label: "Swiss" },
  { value: "br_points", label: "Battle Royale Points" },
] as const;

export function FormatForm({
  action, format,
}: {
  action: (prev: ActionState, fd: FormData) => Promise<ActionState>;
  format?: TournamentFormat;
}) {
  const [state, formAction] = useActionState<ActionState, FormData>(action, {});
  const params = (format?.params ?? {}) as Record<string, number>;
  return (
    <form action={formAction} style={{ maxWidth: 520 }}>
      <ErrorMsg state={state} />
      <Field label="Nume" name="name" required defaultValue={format?.name} />
      <div style={{ display: "flex", flexDirection: "column", gap: 4, marginBottom: 12 }}>
        <label htmlFor="kind" style={{ fontSize: 13, opacity: 0.8 }}>Tip format</label>
        <select
          id="kind"
          name="kind"
          defaultValue={format?.kind ?? "single_elim"}
          style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid var(--line, #333)", background: "transparent", color: "inherit" }}
        >
          {KINDS.map((k) => (
            <option key={k.value} value={k.value}>{k.label}</option>
          ))}
        </select>
      </div>
      <Field label="Best Of (opțional)" name="bestOf" type="number" defaultValue={params.bestOf ?? ""} placeholder="ex: 3" />
      <Field label="Group Size (opțional)" name="groupSize" type="number" defaultValue={params.groupSize ?? ""} placeholder="ex: 4" />
      <SubmitButton>{format ? "Salvează" : "Adaugă format"}</SubmitButton>
    </form>
  );
}
