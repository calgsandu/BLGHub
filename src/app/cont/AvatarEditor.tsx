"use client";

import { useActionState, useState } from "react";
import { Check, Dices, RotateCcw } from "lucide-react";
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
const COLOR_FIELDS: ReadonlySet<keyof AvatarConfig> = new Set(["skin", "hairColor", "jersey"]);

function pickRandom<T>(options: readonly T[]): T {
  return options[Math.floor(Math.random() * options.length)];
}

function randomAvatar(): AvatarConfig {
  return {
    skin: pickRandom(AVATAR_OPTIONS.skin),
    hair: pickRandom(AVATAR_OPTIONS.hair),
    hairColor: pickRandom(AVATAR_OPTIONS.hairColor),
    eyes: pickRandom(AVATAR_OPTIONS.eyes),
    gear: pickRandom(AVATAR_OPTIONS.gear),
    jersey: pickRandom(AVATAR_OPTIONS.jersey),
    background: pickRandom(AVATAR_OPTIONS.background),
  };
}

export function AvatarEditor({ initialConfig }: { initialConfig: unknown }) {
  const [avatar, setAvatar] = useState<AvatarConfig>(() => normalizeAvatarConfig(initialConfig));
  const [state, formAction, pending] = useActionState<AvatarActionState, FormData>(saveAvatarConfig, {});

  function setField<K extends keyof AvatarConfig>(key: K, value: AvatarConfig[K]) {
    setAvatar((current) => ({ ...current, [key]: value }));
  }

  return (
    <div className="aw-avatar-studio">
      <aside className="aw-avatar-stage" aria-label="Previzualizare avatar">
        <span className="aw-avatar-stage-index">PLAYER MODEL / LIVE</span>
        <div className="aw-avatar-canvas">
          <BlgAvatar config={avatar} label="Previzualizare avatar" />
          <span className="aw-avatar-scan" aria-hidden />
        </div>
        <div className="aw-avatar-stage-copy">
          <span>Semnal vizual</span>
          <h2>Avatar BLG</h2>
          <p>Folosit în profil, echipe și clasamente.</p>
        </div>
        <div className="aw-avatar-stage-actions">
          <button type="button" className="aw-text-action" onClick={() => setAvatar(randomAvatar())}>
            <Dices size={14} aria-hidden />
            Aleatoriu
          </button>
          <button type="button" className="aw-text-action" onClick={() => setAvatar(DEFAULT_AVATAR)}>
            <RotateCcw size={14} aria-hidden />
            Resetează
          </button>
        </div>
      </aside>

      <form action={formAction} className="aw-avatar-controls">
        <header className="aw-avatar-controls-head">
          <span>Config / 07</span>
          <h2>Construiește-ți identitatea</h2>
        </header>
        {FIELDS.map((field, fieldIndex) => (
          <fieldset key={field} className="aw-avatar-group">
            <legend><span>{String(fieldIndex + 1).padStart(2, "0")}</span>{FIELD_LABELS[field]}</legend>
            <div className="av-options aw-avatar-options">
              {AVATAR_OPTIONS[field].map((option) =>
                COLOR_FIELDS.has(field) ? (
                  <label
                    key={option}
                    className="av-dot"
                    data-field={field}
                    data-value={option}
                    data-active={avatar[field] === option}
                    title={OPTION_LABELS[field][option]}
                  >
                    <input
                      type="radio"
                      name={field}
                      value={option}
                      checked={avatar[field] === option}
                      onChange={() => setField(field, option)}
                      aria-label={OPTION_LABELS[field][option]}
                    />
                  </label>
                ) : (
                  <label key={option} className="av-chip" data-active={avatar[field] === option}>
                    <input
                      type="radio"
                      name={field}
                      value={option}
                      checked={avatar[field] === option}
                      onChange={() => setField(field, option)}
                    />
                    {OPTION_LABELS[field][option]}
                  </label>
                ),
              )}
            </div>
          </fieldset>
        ))}

        <div className="aw-avatar-save">
          <span>Modificările nu sunt publice până nu le salvezi.</span>
          <button type="submit" className="aw-primary-action" disabled={pending}>
            {!pending && <Check size={15} aria-hidden />}
            {pending ? "Se salvează…" : "Salvează avatarul"}
          </button>
          {state.error && <span className="acc-msg-err" role="alert">{state.error}</span>}
          {state.ok && <span className="acc-msg-ok" role="status">Avatar salvat.</span>}
        </div>
      </form>
    </div>
  );
}
