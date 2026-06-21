"use client";
import { useActionState } from "react";
import { recordResultAction } from "./actions";
import type { ActionState } from "../../../../lib/admin/validation";

export function MatchScoreForm({ matchId, tournamentId }: { matchId: number; tournamentId: number }) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    recordResultAction.bind(null, matchId, tournamentId),
    {},
  );
  return (
    <form action={formAction} className="adm-match-foot">
      <input name="scoreA" type="number" min={0} defaultValue={0} aria-label="Scor 1" />
      <span className="sep">:</span>
      <input name="scoreB" type="number" min={0} defaultValue={0} aria-label="Scor 2" />
      <span className="grow" />
      <button type="submit" className="adm-btn adm-btn-primary adm-btn-sm" disabled={pending}>
        {pending ? "…" : "OK"}
      </button>
      {state.error && <span style={{ color: "var(--blg-loss)", fontSize: 11 }}>{state.error}</span>}
    </form>
  );
}
