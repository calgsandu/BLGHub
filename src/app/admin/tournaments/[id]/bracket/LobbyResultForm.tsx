"use client";
import { useActionState } from "react";
import type { MatchView } from "../../../../lib/db/queries/matches";
import { ErrorMsg, SubmitButton } from "../../../ui";
import { recordLobbyAction } from "./actions";

export function LobbyResultForm({ m, tournamentId }: { m: MatchView; tournamentId: number }) {
  const [state, action] = useActionState(recordLobbyAction.bind(null, m.id, tournamentId), {});
  const parts = [...m.participants].sort((a, b) => a.slot - b.slot);
  return (
    <form action={action} className="adm-lobby">
      <ul className="adm-lobby-list">
        {parts.map((p) => (
          <li key={p.slot} className="adm-lobby-row">
            <span className="adm-lobby-name">{p.name ?? "TBD"}</span>
            {m.status === "done"
              ? <span className="adm-lobby-pts">#{p.placement ?? "–"} · {p.points ?? 0}p</span>
              : <input name={`place_${p.slot}`} type="number" min={1} placeholder="loc" className="adm-input adm-input-sm" defaultValue={p.placement ?? ""} />}
          </li>
        ))}
      </ul>
      {m.status !== "done" && <SubmitButton>Salvează plasamente</SubmitButton>}
      <ErrorMsg state={state} />
    </form>
  );
}
