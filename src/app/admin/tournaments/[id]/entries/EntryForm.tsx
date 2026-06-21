"use client";
import { useActionState } from "react";
import { addEntry } from "./actions";
import { SubmitButton, ErrorMsg, Field } from "../../../ui";
import type { Player, Team } from "../../../../lib/db/schema";

interface EntryFormProps {
  tournamentId: number;
  mode: "team" | "solo";
  players: Player[];
  teams: Team[];
}

export function EntryForm({ tournamentId, mode, players, teams }: EntryFormProps) {
  const [state, formAction] = useActionState(addEntry.bind(null, tournamentId), {});
  return (
    <form action={formAction} className="adm-form adm-card adm-card-pad">
      <h3 style={{ fontFamily: "var(--font-display)", fontSize: "var(--fs-h4)", color: "var(--fg-1)", marginBottom: 14 }}>
        Adaugă participant
      </h3>
      <ErrorMsg state={state} />
      {mode === "team" ? (
        <div className="adm-field">
          <label htmlFor="teamId">Echipă</label>
          <select id="teamId" name="teamId">
            <option value="">— alege echipă —</option>
            {teams.map((t) => (<option key={t.id} value={t.id}>{t.name}</option>))}
          </select>
        </div>
      ) : (
        <div className="adm-field">
          <label htmlFor="playerId">Jucător</label>
          <select id="playerId" name="playerId">
            <option value="">— alege jucător —</option>
            {players.map((p) => (
              <option key={p.id} value={p.id}>{p.name}{p.gamertag ? ` (${p.gamertag})` : ""}</option>
            ))}
          </select>
        </div>
      )}
      <Field label="Seed (opțional)" name="seed" type="number" />
      <div className="adm-form-actions"><SubmitButton>Adaugă</SubmitButton></div>
    </form>
  );
}
