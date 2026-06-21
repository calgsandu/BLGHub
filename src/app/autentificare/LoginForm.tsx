"use client";
import { useActionState, useState } from "react";
import { signInAction, type AuthFormState } from "../lib/auth/actions";
import { authClient } from "../lib/auth/client";

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
      <path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62z" />
      <path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.33A9 9 0 0 0 9 18z" />
      <path fill="#FBBC05" d="M3.97 10.72a5.4 5.4 0 0 1 0-3.44V4.95H.96a9 9 0 0 0 0 8.1l3.01-2.33z" />
      <path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58A9 9 0 0 0 .96 4.95L3.97 7.28C4.68 5.16 6.66 3.58 9 3.58z" />
    </svg>
  );
}

export function LoginForm() {
  const [state, formAction, pending] = useActionState<AuthFormState, FormData>(
    signInAction,
    {},
  );
  const [googleError, setGoogleError] = useState<string | null>(null);

  async function signInWithGoogle() {
    setGoogleError(null);
    const { error } = await authClient.signIn.social({
      provider: "google",
      callbackURL: "/admin",
    });
    if (error) {
      setGoogleError(error.message ?? "Conectarea cu Google a eșuat.");
    }
  }

  return (
    <form action={formAction} className="form-card">
      {(state.error || googleError) && (
        <div
          className="form-msg-ok"
          style={{
            color: "#ff6b6b",
            borderColor: "rgba(255,107,107,0.3)",
            background: "rgba(255,107,107,0.08)",
          }}
        >
          {state.error || googleError}
        </div>
      )}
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

      <div style={{ display: "flex", alignItems: "center", gap: 12, margin: "18px 0", color: "var(--fg-3)", fontSize: 12 }}>
        <span style={{ flex: 1, height: 1, background: "var(--line, rgba(255,255,255,0.12))" }} />
        sau
        <span style={{ flex: 1, height: 1, background: "var(--line, rgba(255,255,255,0.12))" }} />
      </div>

      <button
        type="button"
        onClick={signInWithGoogle}
        style={{
          width: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 10,
          padding: "10px 14px",
          borderRadius: 10,
          border: "1px solid var(--line, rgba(255,255,255,0.15))",
          background: "#fff",
          color: "#1f1f1f",
          fontWeight: 600,
          cursor: "pointer",
        }}
      >
        <GoogleMark />
        Continuă cu Google
      </button>

      <div style={{ display: "flex", justifyContent: "center", marginTop: 20, fontSize: 13, color: "var(--fg-3)" }}>
        <a href="#" style={{ color: "var(--fg-3)" }}>Am uitat parola</a>
      </div>
    </form>
  );
}
