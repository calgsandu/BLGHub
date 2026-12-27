"use client";
import { useState } from "react";
import { useFormStatus } from "react-dom";
import type { ActionState } from "../lib/admin/validation";

/** `pending` vine din useFormAction; un formular cu `action` simplu și-l află singur. */
export function SubmitButton({ children, ...props }: { children: React.ReactNode; pending?: boolean }) {
  const status = useFormStatus();
  const pending = props.pending ?? status.pending;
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

function DangerSubmit({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="adm-btn adm-btn-danger adm-btn-sm" disabled={pending}>
      {pending ? "Se șterge…" : label}
    </button>
  );
}

export function DeleteButton({
  action,
  label = "Șterge",
  confirmLabel = "Sigur?",
}: {
  action: () => Promise<void>;
  label?: string;
  confirmLabel?: string;
}) {
  const [armed, setArmed] = useState(false);

  if (!armed) {
    return (
      <button
        type="button"
        className="adm-btn adm-btn-danger adm-btn-sm"
        onClick={() => setArmed(true)}
      >
        {label}
      </button>
    );
  }

  return (
    <form
      action={action}
      className="adm-confirm"
      onMouseLeave={() => setArmed(false)}
    >
      <span className="adm-confirm-q">{confirmLabel}</span>
      <DangerSubmit label="Da, șterge" />
      <button
        type="button"
        className="adm-btn adm-btn-ghost adm-btn-sm"
        onClick={() => setArmed(false)}
      >
        Anulează
      </button>
    </form>
  );
}
