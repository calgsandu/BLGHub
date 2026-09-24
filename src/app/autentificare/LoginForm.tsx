"use client";
import Link from "next/link";
import { useActionState } from "react";
import { signInAction, type AuthFormState } from "../lib/auth/actions";
import { GoogleAuth } from "./GoogleAuth";

export function LoginForm({ next }: { next: string }) {
  const [state, formAction, pending] = useActionState<AuthFormState, FormData>(
    signInAction,
    {},
  );

  return (
    <form action={formAction} className="form-card">
      {state.error && <div className="form-msg-err">{state.error}</div>}
      <input type="hidden" name="redirect" value={next} />
      <div className="form-row">
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" required placeholder="tu@example.md" />
      </div>
      <div className="form-row">
        <label htmlFor="password">Parolă</label>
        <input id="password" name="password" type="password" required placeholder="••••••••" />
      </div>
      <button
        type="submit"
        className="btn-primary"
        disabled={pending}
        style={{ width: "100%", justifyContent: "center" }}
      >
        {pending ? "Se conectează…" : "Intră în cont →"}
      </button>

      <GoogleAuth next={next} />

      <div style={{ display: "flex", justifyContent: "center", marginTop: 20, fontSize: 13, color: "var(--fg-3)" }}>
        <Link href="/autentificare?tab=forgot" style={{ color: "var(--fg-3)" }}>Am uitat parola</Link>
      </div>
    </form>
  );
}
