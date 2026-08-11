"use client";

import { useActionState, useState } from "react";
import { ArrowUpRight, ImagePlus, ShieldPlus } from "lucide-react";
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
    <div className="aw-team-create">
      <aside className="aw-team-preview" aria-label="Previzualizare echipă">
        <span className="aw-preview-index">PREVIEW / LIVE</span>
        <div className="aw-team-preview-mark">
          <TeamBadge name={previewName} tag={previewTag} logoUrl={logoUrl.trim() || null} size={104} />
        </div>
        <div className="aw-team-preview-copy">
          <span>[{previewTag}]</span>
          <h2>{previewName}</h2>
          <p>Tu vei fi căpitanul și primul membru activ.</p>
        </div>
        <div className="aw-team-preview-slots" aria-hidden>
          <b>01</b><span /><span /><span /><span />
        </div>
      </aside>

      <form action={formAction} className="aw-create-form">
        <div className="aw-create-form-head">
          <ShieldPlus size={20} aria-hidden />
          <div><span>Configurare roster</span><h2>Identitatea echipei</h2></div>
        </div>

        {state.error && <div className="acc-msg-err" role="alert">{state.error}</div>}

        <div className="aw-field">
          <label htmlFor="team-name"><span>01</span> Nume echipă</label>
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
          <small>Numele public afișat în turnee și roster.</small>
        </div>

        <div className="aw-field">
          <label htmlFor="team-tag"><span>02</span> Tag</label>
          <input
            id="team-tag"
            name="tag"
            type="text"
            maxLength={5}
            placeholder="NMSS"
            value={tag}
            onChange={(event) => setTag(event.target.value.toUpperCase())}
          />
          <small>3–5 caractere recomandate.</small>
        </div>

        <div className="aw-field">
          <label><span>03</span> Logo <ImagePlus size={14} aria-hidden /></label>
          <ImageUpload name="logoUrl" folder="teams" defaultValue={logoUrl} onChange={setLogoUrl} />
          <small>Opțional. Fără logo, BLG generează un badge din inițiale.</small>
        </div>

        <button type="submit" className="aw-primary-action aw-create-submit" disabled={pending}>
          {pending ? "Se creează…" : "Creează echipa"}
          {!pending && <ArrowUpRight size={16} aria-hidden />}
        </button>
      </form>
    </div>
  );
}
