"use client";
import { useActionState } from "react";
import { SubmitButton, ErrorMsg } from "../ui";
import type { ActionState } from "../../lib/admin/validation";
import type { Player } from "../../lib/db/schema";

export function MembersForm({
  action, players, checkedIds,
}: {
  action: (prev: ActionState, fd: FormData) => Promise<ActionState>;
  players: Player[];
  checkedIds: number[];
}) {
  const [state, formAction] = useActionState<ActionState, FormData>(action, {});
  return (
    <div style={{ marginTop: 32 }}>
      <h2 style={{ marginBottom: 12 }}>Membri echipă</h2>
      {state.ok && (
        <div style={{ color: "#6bffb8", marginBottom: 12 }}>Membrii au fost salvați.</div>
      )}
      <ErrorMsg state={state} />
      <form action={formAction} style={{ maxWidth: 520 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 16 }}>
          {players.map((p) => (
            <label key={p.id} style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
              <input
                type="checkbox"
                name="playerId"
                value={p.id}
                defaultChecked={checkedIds.includes(p.id)}
              />
              {p.name}
            </label>
          ))}
        </div>
        <SubmitButton>Salvează membri</SubmitButton>
      </form>
    </div>
  );
}
