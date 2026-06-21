"use client";
import { useActionState } from "react";
import { Field, SubmitButton, ErrorMsg } from "../ui";
import type { ActionState } from "../../lib/admin/validation";
import type { Game, TournamentFormat, Player, Team, Tournament } from "../../lib/db/schema";

const selectStyle = {
  padding: "8px 10px",
  borderRadius: 8,
  border: "1px solid var(--line, #333)",
  background: "transparent",
  color: "inherit",
  width: "100%",
};

const fieldWrap = {
  display: "flex" as const,
  flexDirection: "column" as const,
  gap: 4,
  marginBottom: 12,
};

const labelStyle = { fontSize: 13, opacity: 0.8 };

export function TournamentForm({
  action,
  games,
  formats,
  players,
  teams,
  tournament,
}: {
  action: (prev: ActionState, fd: FormData) => Promise<ActionState>;
  games: Game[];
  formats: TournamentFormat[];
  players: Player[];
  teams: Team[];
  tournament?: Tournament;
}) {
  const [state, formAction] = useActionState<ActionState, FormData>(action, {});

  function toLocalInput(d: Date | null | undefined): string {
    if (!d) return "";
    const dt = new Date(d);
    return new Date(dt.getTime() - dt.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  }
  const startsAtDefault = toLocalInput(tournament?.startsAt) || undefined;

  return (
    <form action={formAction} style={{ maxWidth: 520 }}>
      <ErrorMsg state={state} />

      <Field label="Nume" name="name" required defaultValue={tournament?.name} />
      <Field
        label="Slug (opțional)"
        name="slug"
        defaultValue={tournament?.slug}
        placeholder="se generează din nume"
      />

      <div style={fieldWrap}>
        <label htmlFor="gameId" style={labelStyle}>Joc</label>
        <select id="gameId" name="gameId" defaultValue={tournament?.gameId ?? undefined} style={selectStyle}>
          {games.map((g) => (
            <option key={g.id} value={g.id}>{g.name}</option>
          ))}
        </select>
      </div>

      <div style={fieldWrap}>
        <label htmlFor="formatId" style={labelStyle}>Format</label>
        <select id="formatId" name="formatId" defaultValue={tournament?.formatId ?? ""} style={selectStyle}>
          <option value="">— fără format —</option>
          {formats.map((f) => (
            <option key={f.id} value={f.id}>{f.name}</option>
          ))}
        </select>
      </div>

      <div style={fieldWrap}>
        <label htmlFor="mode" style={labelStyle}>Mod</label>
        <select id="mode" name="mode" defaultValue={tournament?.mode ?? "team"} style={selectStyle}>
          <option value="team">Echipe</option>
          <option value="solo">Solo</option>
        </select>
      </div>

      <div style={fieldWrap}>
        <label htmlFor="status" style={labelStyle}>Status</label>
        <select id="status" name="status" defaultValue={tournament?.status ?? "open"} style={selectStyle}>
          <option value="open">Deschis</option>
          <option value="closing">Se închide</option>
          <option value="full">Plin</option>
          <option value="past">Trecut</option>
        </select>
      </div>

      <Field
        label="Data începerii"
        name="startsAt"
        type="datetime-local"
        defaultValue={startsAtDefault}
      />

      <Field label="Premiu" name="prize" defaultValue={tournament?.prize} />
      <Field label="Locuri maxime" name="maxSlots" type="number" defaultValue={tournament?.maxSlots ?? ""} />

      <div style={fieldWrap}>
        <label htmlFor="winnerPlayerId" style={labelStyle}>Câștigător (jucător)</label>
        <select id="winnerPlayerId" name="winnerPlayerId" defaultValue={tournament?.winnerPlayerId ?? ""} style={selectStyle}>
          <option value="">— niciunul —</option>
          {players.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
      </div>

      <div style={fieldWrap}>
        <label htmlFor="winnerTeamId" style={labelStyle}>Câștigător (echipă)</label>
        <select id="winnerTeamId" name="winnerTeamId" defaultValue={tournament?.winnerTeamId ?? ""} style={selectStyle}>
          <option value="">— nicio echipă —</option>
          {teams.map((t) => (
            <option key={t.id} value={t.id}>{t.name}</option>
          ))}
        </select>
      </div>

      <SubmitButton>{tournament ? "Salvează" : "Adaugă turneu"}</SubmitButton>
    </form>
  );
}
