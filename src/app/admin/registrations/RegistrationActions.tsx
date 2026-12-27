"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { approveRegistration, rejectRegistration } from "./actions";

/** Stările în care adminul nu are nimic de decis. */
const NOTHING_TO_DO: Record<string, string> = {
  draft: "Rosterul nu e complet. Căpitanul nu a trimis încă înscrierea.",
  complete: "Rosterul e complet, dar căpitanul nu a trimis încă înscrierea.",
  no_show: "Check-in ratat, locul a fost eliberat.",
};

export function RegistrationActions({ id, state }: { id: number; state: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [showReject, setShowReject] = useState(false);

  function approve() {
    setError(null);
    start(async () => {
      const res = await approveRegistration(id);
      if (res.error) setError(res.error);
      else router.refresh();
    });
  }
  function reject() {
    setError(null);
    start(async () => {
      const res = await rejectRegistration(id, reason);
      if (res.error) setError(res.error);
      else { setShowReject(false); router.refresh(); }
    });
  }

  if (NOTHING_TO_DO[state]) {
    return <div className="adm-msg adm-msg-warn">{NOTHING_TO_DO[state]}</div>;
  }
  const approved = state === "approved" || state === "checked_in";

  return (
    <div className="adm-card adm-card-pad" style={{ marginTop: 20 }}>
      {error && <div className="adm-msg adm-msg-err">{error}</div>}
      {approved && <div className="adm-msg adm-msg-ok">{state === "checked_in" ? "Check-in făcut" : "Aprobată"}, participantul e în turneu.</div>}
      {state === "waitlisted" && <div className="adm-msg adm-msg-warn">Pe lista de așteptare: intră singură când se eliberează un loc.</div>}
      {state === "rejected" && <div className="adm-msg adm-msg-warn">Respinsă. Poți totuși aproba.</div>}

      {!showReject ? (
        <div style={{ display: "flex", gap: 12 }}>
          {!approved && (
            <button className="adm-btn adm-btn-primary" onClick={approve} disabled={pending}>
              {pending ? "Se procesează…" : "✓ Aprobă & adaugă în turneu"}
            </button>
          )}
          {state !== "rejected" && (
            <button className="adm-btn adm-btn-ghost" onClick={() => setShowReject(true)} disabled={pending}>
              {approved ? "Retrage din turneu" : "Respinge"}
            </button>
          )}
        </div>
      ) : (
        <div className="adm-form">
          <div className="adm-field">
            <label htmlFor="reason">Motiv (opțional, ajunge în emailul participantului)</label>
            <input id="reason" maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Roster incomplet…" />
          </div>
          <div style={{ display: "flex", gap: 12 }}>
            <button className="adm-btn adm-btn-primary" onClick={reject} disabled={pending}>{approved ? "Confirmă retragerea" : "Confirmă respingerea"}</button>
            <button className="adm-btn adm-btn-ghost" onClick={() => setShowReject(false)} disabled={pending}>Anulează</button>
          </div>
        </div>
      )}
    </div>
  );
}
