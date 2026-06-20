"use client";
import { useActionState } from "react";
import { signInAction, type AuthFormState } from "../lib/auth/actions";

export function LoginForm() {
  const [state, formAction, pending] = useActionState<AuthFormState, FormData>(
    signInAction,
    {},
  );
  return (
    <form action={formAction} className="form-card">
      {state.error && (
        <div
          className="form-msg-ok"
          style={{
            color: "#ff6b6b",
            borderColor: "rgba(255,107,107,0.3)",
            background: "rgba(255,107,107,0.08)",
          }}
        >
          {state.error}
        </div>
      )}
      <div className="form-row">
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" required placeholder="tu@example.md" />
      </div>
      <div className="form-row">
        <label htmlFor="password">Parolă</label>
        <input id="password" name="password" type="password" required placeholder="••••••••" />
      </div>
      <button
        type="submit"
        className="btn-primary"
        disabled={pending}
        style={{ width: "100%", justifyContent: "center" }}
      >
        {pending ? "Se conectează…" : "Intră în cont →"}
      </button>
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 20, fontSize: 13, color: "var(--fg-3)" }}>
        <a href="#" style={{ color: "var(--fg-3)" }}>Am uitat parola</a>
        <a href="#" style={{ color: "var(--fg-3)" }}>Intră cu Discord</a>
      </div>
    </form>
  );
}
