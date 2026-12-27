"use client";
import { Field, SubmitButton, ErrorMsg } from "../ui";
import type { ActionState } from "../../lib/admin/validation";
import type { RosterMember } from "../../lib/db/schema";
import { useFormAction } from "../../lib/use-form-action";

export function RosterForm({
  action, member,
}: {
  action: (prev: ActionState, fd: FormData) => Promise<ActionState>;
  member?: RosterMember;
}) {
  const [state, form, pending] = useFormAction<ActionState>(action, {});
  return (
    <form {...form} className="adm-form adm-card adm-card-pad">
      <ErrorMsg state={state} />
      <Field label="Handle (nickname)" name="handle" required defaultValue={member?.handle} />
      <Field label="Nume real" name="name" defaultValue={member?.name} placeholder="dacă lipsește, se folosește handle-ul" />
      <Field label="Rol" name="role" required defaultValue={member?.role} placeholder="Rifler / AWPer / Entry / …" />
      <Field label="Joc" name="game" defaultValue={member?.game ?? "CS2"} placeholder="CS2" />
      <Field label="Inițiale (folosite când nu există poză)" name="initials" defaultValue={member?.initials} placeholder="se generează din handle" />
      <Field label="Accent (hex)" name="accent" defaultValue={member?.accent ?? "#6B5797"} placeholder="#6B5797" />
      <Field label="Status" name="status" defaultValue={member?.status ?? ""} placeholder="Roster principal / Substitute" />
      <Field label="Poză (cale)" name="photoUrl" defaultValue={member?.photoUrl ?? ""} placeholder="/roster/haru.webp — detourată, 3:4" />
      <div className="adm-field">
        <label htmlFor="bio">Descriere</label>
        <textarea id="bio" name="bio" rows={4} defaultValue={member?.bio ?? ""} placeholder="Câteva rânduri despre jucător — apar pe spatele cardului." />
      </div>
      <Field label="Nickname FACEIT" name="faceitNickname" defaultValue={member?.faceitNickname ?? ""} placeholder="exact ca pe FACEIT — aduce elo/K/D/HS live pe card" />
      <Field label="Ordine" name="sortOrder" type="number" defaultValue={member?.sortOrder ?? 0} />
      <div className="adm-form-actions"><SubmitButton pending={pending}>{member ? "Salvează" : "Adaugă membru"}</SubmitButton></div>
    </form>
  );
}
