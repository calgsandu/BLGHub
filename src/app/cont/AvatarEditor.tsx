"use client";

import { useActionState, useState } from "react";
import {
  AVATAR_OPTIONS,
  DEFAULT_AVATAR,
  FIELD_LABELS,
  OPTION_LABELS,
  normalizeAvatarConfig,
  type AvatarConfig,
} from "../lib/avatar";
import { BlgAvatar } from "../components/BlgAvatar";
import { saveAvatarConfig, type AvatarActionState } from "./actions";

const FIELDS = Object.keys(AVATAR_OPTIONS) as (keyof AvatarConfig)[];

export function AvatarEditor({ initialConfig }: { initialConfig: unknown }) {
  const [avatar, setAvatar] = useState<AvatarConfig>(() => normalizeAvatarConfig(initialConfig));
  const [state, formAction, pending] = useActionState<AvatarActionState, FormData>(saveAvatarConfig, {});

  function setField<K extends keyof AvatarConfig>(key: K, value: AvatarConfig[K]) {
    setAvatar((current) => ({ ...current, [key]: value }));
  }

  return (
    <section className="acc-card avatar-card">
      <div className="avatar-card-preview">
        <BlgAvatar config={avatar} label="Avatarul tău BLG" />
        <div>
          <h2 className="acc-card-title">Avatar BLG</h2>
          <p className="acc-empty">Configurează un avatar modular pentru profil, echipe și clasamente.</p>
        </div>
      </div>

      <form action={formAction} className="avatar-builder">
        <div className="avatar-controls">
          {FIELDS.map((field) => (
            <fieldset key={field} className="avatar-field">
              <legend>{FIELD_LABELS[field]}</legend>
              <div className="avatar-choice-grid">
                {AVATAR_OPTIONS[field].map((option) => (
                  <label
                    key={option}
                    className="avatar-choice"
                    data-active={avatar[field] === option}
                    data-field={field}
                    data-value={option}
                  >
                    <input
                      type="radio"
                      name={field}
                      value={option}
                      checked={avatar[field] === option}
                      onChange={() => setField(field, option)}
                    />
                    <span className="avatar-choice-mark" aria-hidden />
                    <span className="avatar-choice-label">{OPTION_LABELS[field][option]}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
        </div>

        <div className="avatar-actions">
          <button type="button" className="reg-btn-ghost acc-btn-sm" onClick={() => setAvatar(DEFAULT_AVATAR)}>
            Resetează
          </button>
          <button type="submit" className="btn-primary acc-btn-sm" disabled={pending}>
            {pending ? "Se salvează..." : "Salvează avatar"}
          </button>
          {state.error && <span className="acc-msg-err">{state.error}</span>}
          {state.ok && <span className="acc-msg-ok">Avatar salvat.</span>}
        </div>
      </form>
    </section>
  );
}
