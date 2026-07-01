"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { approveRegistration, rejectRegistration } from "./actions";

export function RegistrationActions({ id, status }: { id: number; status: string }) {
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

  if (status === "approved") {
    return <div className="adm-msg adm-msg-ok">Aprobată — participant adăugat în turneu.</div>;
  }

  return (
    <div className="adm-card adm-card-pad" style={{ marginTop: 20 }}>
      {error && <div className="adm-msg adm-msg-err">{error}</div>}
      {status === "rejected" && <div className="adm-msg adm-msg-warn">Respinsă. Poți totuși aproba.</div>}

      {!showReject ? (
        <div style={{ display: "flex", gap: 12 }}>
          <button className="adm-btn adm-btn-primary" onClick={approve} disabled={pending}>
            {pending ? "Se procesează…" : "✓ Aprobă & adaugă în turneu"}
          </button>
          {status !== "rejected" && (
            <button className="adm-btn adm-btn-ghost" onClick={() => setShowReject(true)} disabled={pending}>Respinge</button>
          )}
        </div>
      ) : (
        <div className="adm-form">
          <div className="adm-field">
            <label htmlFor="reason">Motiv respingere (opțional)</label>
            <input id="reason" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Roster incomplet…" />
          </div>
          <div style={{ display: "flex", gap: 12 }}>
            <button className="adm-btn adm-btn-primary" onClick={reject} disabled={pending}>Confirmă respingerea</button>
            <button className="adm-btn adm-btn-ghost" onClick={() => setShowReject(false)} disabled={pending}>Anulează</button>
          </div>
        </div>
      )}
    </div>
  );
}
