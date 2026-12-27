"use client";
import { Field, SubmitButton, ErrorMsg } from "../ui";
import type { ActionState } from "../../lib/admin/validation";
import type { TournamentFormat } from "../../lib/db/schema";
import { useFormAction } from "../../lib/use-form-action";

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
  const [state, form, pending] = useFormAction<ActionState>(action, {});
  const params = (format?.params ?? {}) as Record<string, number>;
  return (
    <form {...form} className="adm-form adm-card adm-card-pad">
      <ErrorMsg state={state} />
      <Field label="Nume" name="name" required defaultValue={format?.name} />
      <div className="adm-field">
        <label htmlFor="kind">Tip format</label>
        <select id="kind" name="kind" defaultValue={format?.kind ?? "single_elim"}>
          {KINDS.map((k) => (
            <option key={k.value} value={k.value}>{k.label}</option>
          ))}
        </select>
      </div>
      <div className="adm-grid-2">
        <Field label="Best Of (opțional)" name="bestOf" type="number" defaultValue={params.bestOf ?? ""} placeholder="ex: 3" />
        <Field label="Group Size (opțional)" name="groupSize" type="number" defaultValue={params.groupSize ?? ""} placeholder="ex: 4" />
      </div>
      <div className="adm-form-actions"><SubmitButton pending={pending}>{format ? "Salvează" : "Adaugă format"}</SubmitButton></div>
    </form>
  );
}
