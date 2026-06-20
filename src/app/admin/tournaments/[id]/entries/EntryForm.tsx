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
    <form action={formAction} style={{ display: "flex", flexDirection: "column", gap: 8, maxWidth: 400 }}>
      <h3 style={{ marginBottom: 8 }}>Adaugă participant</h3>
      <ErrorMsg state={state} />
      {mode === "team" ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 4, marginBottom: 12 }}>
          <label htmlFor="teamId" style={{ fontSize: 13, opacity: 0.8 }}>Echipă</label>
          <select
            id="teamId"
            name="teamId"
            style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid var(--line, #333)", background: "transparent", color: "inherit" }}
          >
            <option value="">— alege echipă —</option>
            {teams.map((t) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 4, marginBottom: 12 }}>
          <label htmlFor="playerId" style={{ fontSize: 13, opacity: 0.8 }}>Jucător</label>
          <select
            id="playerId"
            name="playerId"
            style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid var(--line, #333)", background: "transparent", color: "inherit" }}
          >
            <option value="">— alege jucător —</option>
            {players.map((p) => (
              <option key={p.id} value={p.id}>{p.name}{p.gamertag ? ` (${p.gamertag})` : ""}</option>
            ))}
          </select>
        </div>
      )}
      <Field label="Seed (opțional)" name="seed" type="number" />
      <SubmitButton>Adaugă</SubmitButton>
    </form>
  );
}
