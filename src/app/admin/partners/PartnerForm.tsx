"use client";
import { Field, SubmitButton, ErrorMsg } from "../ui";
import { ImageUpload } from "../../components/ImageUpload";
import type { ActionState } from "../../lib/admin/validation";
import type { Partner } from "../../lib/db/schema";
import { useFormAction } from "../../lib/use-form-action";

const TIERS: { value: Partner["tier"]; label: string }[] = [
  { value: "principal", label: "Partener principal" },
  { value: "media", label: "Partener media" },
  { value: "partener", label: "Partener" },
];

export function PartnerForm({
  action, partner,
}: {
  action: (prev: ActionState, fd: FormData) => Promise<ActionState>;
  partner?: Partner;
}) {
  const [state, form, pending] = useFormAction<ActionState>(action, {});
  return (
    <form {...form} className="adm-form adm-card adm-card-pad">
      <ErrorMsg state={state} />
      <Field label="Nume" name="name" required defaultValue={partner?.name} />
      <div className="adm-field">
        <label>Logo</label>
        <ImageUpload name="logoUrl" folder="partners" defaultValue={partner?.logoUrl} />
      </div>
      <Field label="Link site" name="url" defaultValue={partner?.url ?? ""} placeholder="https://…" />
      <div className="adm-field">
        <label htmlFor="tier">Categorie</label>
        <select id="tier" name="tier" defaultValue={partner?.tier ?? "partener"}>
          {TIERS.map((t) => (
            <option key={t.value} value={t.value}>{t.label}</option>
          ))}
        </select>
      </div>
      <Field label="Ordine" name="sortOrder" type="number" defaultValue={partner?.sortOrder ?? 0} />
      <div className="adm-form-actions"><SubmitButton pending={pending}>{partner ? "Salvează" : "Adaugă partener"}</SubmitButton></div>
    </form>
  );
}
