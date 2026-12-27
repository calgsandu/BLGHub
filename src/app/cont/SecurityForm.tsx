"use client";

import { useState } from "react";
import { authClient } from "../lib/auth/client";
import { passwordErrorText } from "../lib/auth/password-error";

export function SecurityForm() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setOk(false);

    // React clears e.currentTarget once the handler awaits, so keep the element.
    const formElement = e.currentTarget;
    const form = new FormData(formElement);
    const currentPassword = String(form.get("currentPassword") ?? "");
    const newPassword = String(form.get("newPassword") ?? "");
    const confirmPassword = String(form.get("confirmPassword") ?? "");

    if (newPassword.length < 8) {
      setError("Parola nouă trebuie să aibă cel puțin 8 caractere.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Parolele nu se potrivesc.");
      return;
    }

    setPending(true);
    // The client throws on a refusal instead of returning it: uncaught, the button would spin forever.
    const authError = await authClient
      .changePassword({ currentPassword, newPassword, revokeOtherSessions: true })
      .then(({ error }) => error, (error: unknown) => error ?? new Error());
    setPending(false);

    if (authError) {
      setError(passwordErrorText(authError));
      return;
    }
    setOk(true);
    formElement.reset();
  }

  return (
    <section className="acc-card acc-card-narrow">
      <form onSubmit={handleSubmit}>
        {error && <div className="acc-msg-err">{error}</div>}
        {ok && <div className="acc-msg-ok">Parola a fost schimbată. Celelalte dispozitive au fost deconectate.</div>}
        <div className="form-row">
          <label htmlFor="currentPassword">Parola curentă</label>
          <input id="currentPassword" name="currentPassword" type="password" required placeholder="••••••••" />
        </div>
        <div className="form-grid-2">
          <div className="form-row">
            <label htmlFor="newPassword">Parolă nouă</label>
            <input id="newPassword" name="newPassword" type="password" required minLength={8} placeholder="••••••••" />
          </div>
          <div className="form-row">
            <label htmlFor="confirmPassword">Confirmă parola</label>
            <input id="confirmPassword" name="confirmPassword" type="password" required minLength={8} placeholder="••••••••" />
          </div>
        </div>
        <button type="submit" className="acc-btn" disabled={pending}>
          {pending ? "Se schimbă..." : "Schimbă parola"}
        </button>
      </form>
    </section>
  );
}
