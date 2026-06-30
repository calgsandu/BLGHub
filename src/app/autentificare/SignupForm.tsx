"use client";
import { useActionState } from "react";
import { signUpAction, type AuthFormState } from "../lib/auth/actions";

export function SignupForm() {
  const [state, formAction, pending] = useActionState<AuthFormState, FormData>(
    signUpAction,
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
        <label htmlFor="su-name">Nume afișat</label>
        <input id="su-name" name="name" type="text" required placeholder="Andrei Popescu" />
      </div>
      <div className="form-row">
        <label htmlFor="su-email">Email</label>
        <input id="su-email" name="email" type="email" required placeholder="tu@example.md" />
      </div>
      <div className="form-row">
        <label htmlFor="su-pass">Parolă</label>
        <input id="su-pass" name="password" type="password" required placeholder="min. 8 caractere" />
      </div>
      <div className="form-row">
        <label htmlFor="su-confirm">Confirmare parolă</label>
        <input id="su-confirm" name="confirmPassword" type="password" required placeholder="••••••••" />
      </div>
      <button
        type="submit"
        className="btn-primary"
        disabled={pending}
        style={{ width: "100%", justifyContent: "center" }}
      >
        {pending ? "Se creează contul…" : "Creează cont →"}
      </button>
    </form>
  );
}
