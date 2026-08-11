"use client";

import { useActionState } from "react";
import {
  resendVerificationAction,
  type AuthEmailActionState,
} from "../lib/auth/actions";

export function VerificationForm({ email }: { email: string }) {
  const [state, action, pending] = useActionState<AuthEmailActionState, FormData>(
    resendVerificationAction,
    {},
  );

  return (
    <form action={action} className="email-verification-form">
      <input type="hidden" name="email" value={email} />
      <button type="submit" className="btn-primary" disabled={pending}>
        {pending ? "Se retrimite…" : "Retrimite emailul"}
      </button>
      {state.ok && <p className="form-msg-ok" aria-live="polite">Dacă adresa este eligibilă, mesajul a fost retrimis.</p>}
    </form>
  );
}
