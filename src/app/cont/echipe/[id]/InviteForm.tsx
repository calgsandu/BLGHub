"use client";
import { useActionState } from "react";
import { inviteMember, type TeamActionState } from "../actions";

export function InviteForm({ teamId }: { teamId: number }) {
  const [state, formAction, pending] = useActionState<TeamActionState, FormData>(
    (_prev, fd) => inviteMember(teamId, String(fd.get("email") ?? "")),
    {},
  );

  return (
    <section className="ls-section" style={{ marginTop: 20 }}>
      <h2 style={{ fontSize: 16, marginBottom: 12 }}>Invită jucător</h2>
      {state.error && (
        <div style={{ color: "#ff6b6b", marginBottom: 12, fontSize: 14 }}>{state.error}</div>
      )}
      {state.ok && (
        <div style={{ color: "#34d399", marginBottom: 12, fontSize: 14 }}>Invitație trimisă.</div>
      )}
      <form action={formAction} style={{ display: "flex", gap: 8 }}>
        <input name="email" type="email" placeholder="email@jucator.md" required
          style={{ flex: 1, padding: "8px 12px", borderRadius: 8, border: "1px solid var(--line)", background: "var(--surface-1)", color: "var(--fg-1)" }}
        />
        <button type="submit" className="btn-primary" disabled={pending}>
          {pending ? "…" : "Invită"}
        </button>
      </form>
      <p style={{ fontSize: 12, color: "var(--fg-3)", marginTop: 8 }}>
        Jucătorul trebuie să aibă cont pe BLG Hub.
      </p>
    </section>
  );
}
