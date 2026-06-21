"use client";
import { useFormStatus } from "react-dom";
import type { ActionState } from "../lib/admin/validation";

export function SubmitButton({ children }: { children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="adm-btn adm-btn-primary" disabled={pending}>
      {pending ? "Se salvează…" : children}
    </button>
  );
}

export function ErrorMsg({ state }: { state: ActionState }) {
  if (state.error) return <div className="adm-msg adm-msg-err">{state.error}</div>;
  if (state.ok) return <div className="adm-msg adm-msg-ok">Salvat.</div>;
  return null;
}

export function Field({
  label, name, type = "text", defaultValue, required, placeholder,
}: {
  label: string; name: string; type?: string;
  defaultValue?: string | number | null; required?: boolean; placeholder?: string;
}) {
  return (
    <div className="adm-field">
      <label htmlFor={name}>{label}</label>
      <input
        id={name} name={name} type={type} required={required}
        defaultValue={defaultValue ?? undefined} placeholder={placeholder}
      />
    </div>
  );
}

export function DeleteButton({ action, label = "Șterge" }: { action: () => Promise<void>; label?: string }) {
  return (
    <form action={action} style={{ display: "inline" }}>
      <button type="submit" className="adm-btn adm-btn-danger adm-btn-sm">{label}</button>
    </form>
  );
}
