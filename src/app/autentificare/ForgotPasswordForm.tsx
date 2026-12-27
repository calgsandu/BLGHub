"use client";

import {
  requestPasswordResetAction,
  type AuthEmailActionState,
} from "../lib/auth/actions";
import { useFormAction } from "../lib/use-form-action";

export function ForgotPasswordForm() {
  const [state, form, pending] = useFormAction<AuthEmailActionState>(
    requestPasswordResetAction,
    {},
  );

  return (
    <form {...form} className="form-card">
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
