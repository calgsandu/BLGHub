"use client";
import { useFormStatus } from "react-dom";
import type { ActionState } from "../lib/admin/validation";

export function SubmitButton({ children }: { children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn-primary" disabled={pending}>
      {pending ? "Se salvează…" : children}
    </button>
  );
}

export function ErrorMsg({ state }: { state: ActionState }) {
  if (!state.error) return null;
  return (
    <div style={{ color: "#ff6b6b", border: "1px solid rgba(255,107,107,.3)", background: "rgba(255,107,107,.08)", padding: "8px 12px", borderRadius: 8, marginBottom: 12 }}>
      {state.error}
    </div>
  );
}

export function Field({
  label, name, type = "text", defaultValue, required, placeholder,
}: {
  label: string; name: string; type?: string;
  defaultValue?: string | number | null; required?: boolean; placeholder?: string;
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 4, marginBottom: 12 }}>
      <label htmlFor={name} style={{ fontSize: 13, opacity: 0.8 }}>{label}</label>
      <input
        id={name} name={name} type={type} required={required}
        defaultValue={defaultValue ?? undefined} placeholder={placeholder}
        style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid var(--line, #333)", background: "transparent", color: "inherit" }}
      />
    </div>
  );
}

export function DeleteButton({ action, label = "Șterge" }: { action: () => Promise<void>; label?: string }) {
  return (
    <form action={action} style={{ display: "inline" }}>
      <button type="submit" style={{ color: "#ff6b6b", background: "none", border: "none", cursor: "pointer" }}>{label}</button>
    </form>
  );
}
