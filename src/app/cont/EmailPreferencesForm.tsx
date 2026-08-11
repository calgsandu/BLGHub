"use client";

import { useActionState } from "react";
import type { PlayerEmailPreferences } from "../lib/email/preferences";
import {
  updateEmailPreferences,
  type EmailPreferencesActionState,
} from "./actions";

const options: Array<{
  key: keyof PlayerEmailPreferences;
  label: string;
  description: string;
}> = [
  {
    key: "teamInvites",
    label: "Invitații în echipă",
    description: "Primești un email când un căpitan te invită într-o echipă.",
  },
  {
    key: "tournamentUpdates",
    label: "Actualizări despre turnee",
    description: "Confirmări și schimbări de stare pentru înscrierile tale.",
  },
  {
    key: "checkinReminders",
    label: "Remindere de check-in",
    description: "Avertizări înainte ca fereastra de check-in să se închidă.",
  },
];

export function EmailPreferencesForm({ preferences }: { preferences: PlayerEmailPreferences }) {
  const [state, action, pending] = useActionState<EmailPreferencesActionState, FormData>(
    updateEmailPreferences,
    {},
  );

  return (
    <form action={action} className="aw-email-preferences">
      <div className="aw-email-preference-list">
        {options.map((option) => (
          <label key={option.key} className="aw-email-preference">
            <span>
              <strong>{option.label}</strong>
              <small>{option.description}</small>
            </span>
            <input
              type="checkbox"
              name={option.key}
              defaultChecked={preferences[option.key]}
            />
          </label>
        ))}
      </div>
      {state.error && <p className="acc-msg-err" role="alert">{state.error}</p>}
      {state.ok && <p className="acc-msg-ok" aria-live="polite">Preferințele au fost salvate.</p>}
      <button type="submit" className="acc-btn" disabled={pending}>
        {pending ? "Se salvează…" : "Salvează preferințele"}
      </button>
    </form>
  );
}
