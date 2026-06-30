"use client";
import { useActionState } from "react";
import { inviteMember, type TeamActionState } from "../actions";

export function InviteForm({ teamId }: { teamId: number }) {
  const [state, formAction, pending] = useActionState<TeamActionState, FormData>(
    (_prev, fd) => inviteMember(teamId, String(fd.get("email") ?? "")),
    {},
  );

  return (
    <section className="acc-card">
      <h2 className="acc-card-title">Invită jucător</h2>
      {state.error && <div className="acc-msg-err">{state.error}</div>}
      {state.ok && <div className="acc-msg-ok">Invitație trimisă.</div>}
      <form action={formAction} style={{ display: "flex", gap: 8 }}>
        <input name="email" type="email" placeholder="email@jucator.md" required className="acc-invite-input" />
        <button type="submit" className="btn-primary" disabled={pending}>
          {pending ? "…" : "Invită"}
        </button>
      </form>
      <p className="acc-sub" style={{ marginTop: 10 }}>
        Jucătorul trebuie să aibă deja cont pe BLG Hub.
      </p>
    </section>
  );
}
