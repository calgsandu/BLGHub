"use client";

import { useActionState } from "react";
import {
  requestPasswordResetAction,
  type AuthEmailActionState,
} from "../lib/auth/actions";

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState<AuthEmailActionState, FormData>(
    requestPasswordResetAction,
    {},
  );

  return (
    <form action={action} className="form-card">
      <p className="auth-form-intro">Introdu adresa contului și îți vom trimite instrucțiunile de resetare.</p>
      <div className="form-row">
        <label htmlFor="reset-email">Email</label>
        <input id="reset-email" name="email" type="email" required autoComplete="email" placeholder="tu@example.md" />
      </div>
      {state.ok && (
        <div className="form-msg-ok" aria-live="polite">
          Dacă există un cont pentru această adresă, vei primi imediat instrucțiunile.
        </div>
      )}
      {state.error && <div className="form-msg-err" role="alert">{state.error}</div>}
      <button type="submit" className="btn-primary" disabled={pending} style={{ width: "100%", justifyContent: "center" }}>
        {pending ? "Se trimite…" : "Trimite linkul de resetare"}
      </button>
    </form>
  );
}
