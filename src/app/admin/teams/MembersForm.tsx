"use client";
import { SubmitButton, ErrorMsg } from "../ui";
import type { ActionState } from "../../lib/admin/validation";
import type { Player } from "../../lib/db/schema";
import { useFormAction } from "../../lib/use-form-action";

export function MembersForm({
  action, players, checkedIds,
}: {
  action: (prev: ActionState, fd: FormData) => Promise<ActionState>;
  players: Player[];
  checkedIds: number[];
}) {
  const [state, form, pending] = useFormAction<ActionState>(action, {});
  return (
    <div style={{ marginTop: 32 }}>
      <h2>Membri echipă</h2>
      {state.ok && <div className="adm-msg adm-msg-ok">Membrii au fost salvați.</div>}
      <ErrorMsg state={state} />
      <form {...form} className="adm-form wide adm-card adm-card-pad">
        {players.length === 0 ? (
          <p className="muted" style={{ color: "var(--fg-3)", marginBottom: 16 }}>Niciun jucător disponibil. Adaugă jucători întâi.</p>
        ) : (
          <div className="adm-members">
            {players.map((p) => (
              <label key={p.id} className="adm-check">
                <input type="checkbox" name="playerId" value={p.id} defaultChecked={checkedIds.includes(p.id)} />
                {p.name}
              </label>
            ))}
          </div>
        )}
        <div className="adm-form-actions"><SubmitButton pending={pending}>Salvează membri</SubmitButton></div>
      </form>
    </div>
  );
}
