"use client";

import { useActionState } from "react";
import { assignBracketSlotAction } from "./actions";
import type { ActionState } from "../../../../lib/admin/validation";

export type BracketEntryOption = { id: number; displayName: string };

export function BracketSlotForm({
  tournamentId,
  matchId,
  slot,
  entryId,
  entries,
}: {
  tournamentId: number;
  matchId: number;
  slot: number;
  entryId: number | null;
  entries: BracketEntryOption[];
}) {
  const action = assignBracketSlotAction.bind(null, tournamentId, matchId, slot);
  const [state, formAction] = useActionState<ActionState, FormData>(action, {});

  return (
    <form action={formAction} className="adm-slot-form">
      <select name="entryId" defaultValue={entryId ?? ""} aria-label={`Slot ${slot}`}>
        <option value="">Slot liber</option>
        {entries.map((entry) => (
          <option key={entry.id} value={entry.id}>{entry.displayName}</option>
        ))}
      </select>
      <button type="submit" className="adm-btn adm-btn-ghost adm-btn-sm">Salvează</button>
      {state.error && <span className="adm-slot-error">{state.error}</span>}
      {state.ok && <span className="adm-slot-ok">Salvat</span>}
    </form>
  );
}
