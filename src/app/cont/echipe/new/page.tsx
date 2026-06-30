"use client";
import { useActionState } from "react";
import { createTeam, type TeamActionState } from "../actions";

export default function EchipaNoua() {
  const [state, formAction, pending] = useActionState<TeamActionState, FormData>(createTeam, {});

  return (
    <>
      <section className="page-hero" style={{ paddingBottom: 20 }}>
        <h1>Echipă <span className="accent">nouă</span></h1>
      </section>
      <div className="ls-wrap">
        <section className="ls-section">
          <form action={formAction} className="form-card">
            {state.error && (
              <div className="form-msg-ok" style={{ color: "#ff6b6b", borderColor: "rgba(255,107,107,0.3)", background: "rgba(255,107,107,0.08)" }}>
                {state.error}
              </div>
            )}
            <div className="form-row">
              <label htmlFor="name">Nume echipă</label>
              <input id="name" name="name" type="text" required placeholder="Nemesis MD" />
            </div>
            <div className="form-row">
              <label htmlFor="tag">Tag (3-5 litere, opțional)</label>
              <input id="tag" name="tag" type="text" maxLength={5} placeholder="NMSS" />
            </div>
            <div className="form-row">
              <label htmlFor="logoUrl">URL logo (opțional)</label>
              <input id="logoUrl" name="logoUrl" type="url" placeholder="https://…" />
            </div>
            <button type="submit" className="btn-primary" disabled={pending} style={{ width: "100%", justifyContent: "center" }}>
              {pending ? "Se creează…" : "Creează echipa →"}
            </button>
          </form>
        </section>
      </div>
    </>
  );
}
