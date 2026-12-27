"use client";

import { useActionState, useState } from "react";
import { TeamBadge } from "../../../components/TeamBadge";
import { ImageUpload } from "../../../components/ImageUpload";
import { createTeam, type TeamActionState } from "../actions";

export function TeamCreateForm() {
  const [state, formAction, pending] = useActionState<TeamActionState, FormData>(createTeam, {});
  const [name, setName] = useState("");
  const [tag, setTag] = useState("");
  const [logoUrl, setLogoUrl] = useState("");

  const previewName = name.trim() || "Echipa ta";
  const previewTag = tag.trim().toUpperCase() || "BLG";

  return (
    <form action={formAction} className="ac-create">
      <div className="ac-create-fields">
        {state.error && <div className="acc-msg-err" role="alert">{state.error}</div>}

        <div className="ac-field">
          <label htmlFor="team-name">Nume echipă</label>
          <input
            id="team-name"
            name="name"
            type="text"
            required
            maxLength={80}
            placeholder="Nemesis Moldova"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </div>

        <div className="ac-field">
          <label htmlFor="team-tag">Tag, 3–5 caractere</label>
          <input
            id="team-tag"
            name="tag"
            type="text"
            maxLength={5}
            placeholder="NMSS"
            value={tag}
            onChange={(event) => setTag(event.target.value.toUpperCase())}
          />
        </div>

        <div className="ac-field">
          <label>Logo, opțional</label>
          <ImageUpload name="logoUrl" folder="teams" defaultValue={logoUrl} onChange={setLogoUrl} allowUrl={false} />
        </div>

        <button type="submit" className="btn-primary" disabled={pending}>
          {pending ? "Se creează…" : "Creează echipa"}
          {!pending && <span className="arrow">→</span>}
        </button>
      </div>

      <aside className="ac-create-preview" aria-label="Previzualizare echipă">
        <TeamBadge name={previewName} tag={previewTag} logoUrl={logoUrl.trim() || null} size={104} />
        <b>{previewName}</b>
        <small>[{previewTag}], tu ești căpitanul</small>
      </aside>
    </form>
  );
}
