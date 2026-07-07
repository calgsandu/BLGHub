"use client";
import { useActionState, startTransition } from "react";
import { closeCheckinAction } from "./actions";
import type { ActionState } from "../../lib/admin/validation";

export function CloseCheckinButton({ tournamentId, name }: { tournamentId: number; name: string }) {
  const [state, dispatch, pending] = useActionState<ActionState, number>(
    async (_prev, id) => closeCheckinAction(id),
    {},
  );
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
      <button
        type="button"
        className="acc-btn-ghost acc-btn-sm"
        disabled={pending}
        title={`Marchează no-show pentru înscrierile neconfirmate din ${name} și promovează lista de așteptare`}
        onClick={() => {
          if (confirm(`Închizi check-in-ul pentru „${name}"? Înscrierile aprobate fără check-in devin no-show.`)) {
            startTransition(() => dispatch(tournamentId));
          }
        }}
      >
        {pending ? "Se închide…" : "Închide check-in"}
      </button>
      {state.ok && <span style={{ color: "var(--blg-win-green)", fontSize: 12 }}>✓</span>}
      {state.error && <span style={{ color: "var(--blg-loss)", fontSize: 12 }}>{state.error}</span>}
    </span>
  );
}
