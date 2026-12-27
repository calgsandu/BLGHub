"use client";
import { useActionState, useState } from "react";
import { createPortal } from "react-dom";
import { Pencil, X } from "lucide-react";
import { ImageUpload } from "../../../components/ImageUpload";
import { updateTeamLogo, type TeamActionState } from "../actions";

/**
 * Editor de logo pe pagina echipei — vizibil doar căpitanului.
 * Închis: badge-ul (children) + buton creion suprapus. Deschis: caseta de
 * upload ia locul badge-ului.
 */
export function TeamLogoEditor({
  teamId,
  logoUrl,
  children,
}: {
  teamId: number;
  logoUrl: string | null;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState<TeamActionState, FormData>(
    updateTeamLogo.bind(null, teamId),
    {},
  );

  // Închide formularul la salvare reușită (ajustare de stare în render, fără effect).
  const [seenOk, setSeenOk] = useState(state);
  if (state !== seenOk) {
    setSeenOk(state);
    if (state.ok) setOpen(false);
  }

  return (
    <span className="aw-logo-edit-wrap">
      {children}
      <button
        type="button"
        className="aw-logo-edit-btn"
        aria-label="Schimbă logo-ul echipei"
        title="Schimbă logo"
        onClick={() => setOpen(true)}
      >
        <Pencil size={13} aria-hidden />
      </button>
      {open && createPortal(
        <div className="aw-logo-modal" onClick={() => setOpen(false)}>
          <form action={formAction} className="aw-logo-edit" onClick={(e) => e.stopPropagation()}>
            <div className="aw-logo-edit-head">
              <span>Logo echipă</span>
              <button type="button" className="ac-icon-btn" aria-label="Închide" onClick={() => setOpen(false)}>
                <X size={14} aria-hidden />
              </button>
            </div>
            <ImageUpload name="logoUrl" folder="teams" defaultValue={logoUrl} allowUrl={false} />
            {state.error && <div className="acc-msg-err" role="alert">{state.error}</div>}
            <button type="submit" className="btn-primary" disabled={pending}>
              {pending ? "Se salvează…" : "Salvează logo"}
            </button>
          </form>
        </div>,
        document.body,
      )}
    </span>
  );
}
