"use client";

import Link from "next/link";
import { useActionState } from "react";
import { resetPasswordAction, type AuthEmailActionState } from "../lib/auth/actions";

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState<AuthEmailActionState, FormData>(resetPasswordAction, {});

  if (state.ok) {
    return (
      <div className="form-card email-auth-success" aria-live="polite">
        <h2>Parolă schimbată</h2>
        <p>Poți intra acum în cont cu parola nouă.</p>
        <Link href="/autentificare?tab=login" className="btn-primary">Intră în cont</Link>
      </div>
    );
  }

  return (
    <form action={action} className="form-card">
      <input type="hidden" name="token" value={token} />
      {state.error && <div className="form-msg-err" role="alert">{state.error}</div>}
      <div className="form-row">
        <label htmlFor="new-password">Parolă nouă</label>
        <input id="new-password" name="newPassword" type="password" minLength={8} required autoComplete="new-password" />
      </div>
      <div className="form-row">
        <label htmlFor="confirm-password">Confirmă parola</label>
        <input id="confirm-password" name="confirmPassword" type="password" minLength={8} required autoComplete="new-password" />
      </div>
      <button type="submit" className="btn-primary" disabled={pending} style={{ width: "100%", justifyContent: "center" }}>
        {pending ? "Se salvează…" : "Salvează parola nouă"}
      </button>
    </form>
  );
}
