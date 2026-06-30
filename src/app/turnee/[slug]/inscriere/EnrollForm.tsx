"use client";
import { useActionState, startTransition, useState } from "react";
import { submitRegistrationLoggedIn, type EnrollState, type EnrollInput } from "./actions";
import type { Tournament, Player } from "../../../lib/db/schema";
import type { MyTeam } from "../../../lib/db/queries/account";

export function EnrollForm({
  tournament,
  player,
  myTeams,
}: {
  tournament: Tournament;
  player: Player | null;
  myTeams: MyTeam[];
}) {
  const [state, dispatch, pending] = useActionState<EnrollState, EnrollInput>(
    submitRegistrationLoggedIn,
    {},
  );
  const [selectedTeamId, setSelectedTeamId] = useState<number | null>(
    myTeams[0]?.id ?? null,
  );
  const [rulesAccepted, setRulesAccepted] = useState(false);

  function submit() {
    startTransition(() =>
      dispatch({
        tournamentId: tournament.id,
        teamId: tournament.mode === "team" ? (selectedTeamId ?? undefined) : undefined,
        rulesAccepted,
      }),
    );
  }

  if (!player) {
    return (
      <p style={{ color: "var(--fg-3)" }}>
        Profilul tău nu a fost găsit. Contactează adminul.
      </p>
    );
  }

  if (state.ok) {
    return (
      <div className="form-msg-ok">
        ✓ Înscrierea a fost primită. Vei fi contactat pe email / Discord după confirmare.
      </div>
    );
  }

  return (
    <div className="form-card" style={{ maxWidth: 520 }}>
      {state.error && (
        <div className="reg-error">{state.error}</div>
      )}

      {tournament.mode === "team" ? (
        <>
          {myTeams.length === 0 ? (
            <p style={{ color: "var(--fg-3)", marginBottom: 16 }}>
              Nu ai nicio echipă. <a href="/cont/echipe/new" style={{ color: "var(--blg-purple-300)" }}>Creează una →</a>
            </p>
          ) : (
            <div className="form-row" style={{ marginBottom: 16 }}>
              <label>Echipă</label>
              <select
                value={selectedTeamId ?? ""}
                onChange={(e) => setSelectedTeamId(Number(e.target.value))}
              >
                {myTeams.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}{t.tag ? ` [${t.tag}]` : ""}</option>
                ))}
              </select>
            </div>
          )}
        </>
      ) : (
        <div style={{ marginBottom: 16, padding: "12px 16px", background: "var(--surface-1)", borderRadius: 8 }}>
          <p style={{ margin: 0, fontSize: 14 }}>
            Te înscrii ca: <strong>{player.gamertag ?? player.name}</strong>
          </p>
        </div>
      )}

      <label className="reg-rules" style={{ display: "flex", gap: 10, alignItems: "flex-start", marginBottom: 20, fontSize: 14 }}>
        <input type="checkbox" checked={rulesAccepted} onChange={(e) => setRulesAccepted(e.target.checked)} />
        <span>Am citit și accept regulamentul și codul de conduită BLG Hub.</span>
      </label>

      <button
        type="button"
        className="btn-primary"
        style={{ width: "100%", justifyContent: "center" }}
        onClick={submit}
        disabled={pending || (tournament.mode === "team" && myTeams.length === 0)}
      >
        {pending ? "Se înscrie…" : "Confirmă înscrierea →"}
      </button>
    </div>
  );
}
