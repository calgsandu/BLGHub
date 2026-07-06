"use client";

import { useActionState } from "react";
import { updateProfile, type ProfileActionState } from "./actions";

export function ProfileForm({
  email, name, phone, discord,
}: {
  email: string;
  name: string;
  phone: string | null;
  discord: string | null;
}) {
  const [state, formAction, pending] = useActionState<ProfileActionState, FormData>(updateProfile, {});

  return (
    <section className="acc-card acc-card-narrow">
      <h2 className="acc-card-title">Profil</h2>
      <form action={formAction}>
        {state.error && <div className="acc-msg-err">{state.error}</div>}
        {state.ok && <div className="acc-msg-ok">Profil salvat.</div>}
        <div className="form-grid-2">
          <div className="form-row">
            <label htmlFor="name">Nume afișat</label>
            <input id="name" name="name" type="text" required defaultValue={name} maxLength={80} />
          </div>
          <div className="form-row">
            <label htmlFor="email-ro">Email</label>
            <input id="email-ro" type="email" value={email} readOnly disabled />
          </div>
        </div>
        <div className="form-grid-2">
          <div className="form-row">
            <label htmlFor="phone">Telefon</label>
            <input id="phone" name="phone" type="tel" defaultValue={phone ?? ""} placeholder="+373 6X XXX XXX" />
          </div>
          <div className="form-row">
            <label htmlFor="discord">Discord</label>
            <input id="discord" name="discord" type="text" defaultValue={discord ?? ""} placeholder="username" />
          </div>
        </div>
        <p className="acc-form-note">Emailul de autentificare nu poate fi schimbat aici — contactează un admin.</p>
        <button type="submit" className="acc-btn" disabled={pending}>
          {pending ? "Se salvează..." : "Salvează profilul"}
        </button>
      </form>
    </section>
  );
}
