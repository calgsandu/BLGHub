"use client";
import { useState } from "react";
import { authClient } from "../lib/auth/client";

// Logout MUST be client-side. authClient.signOut() clears the cached session and
// broadcasts SIGNED_OUT so useSession() updates everywhere. The server action
// `auth.signOut()` inside a <form action> throws "unexpected response from server"
// (it returns a redirect the action layer can't consume) and never clears the
// client cache — that was the broken logout in both /cont and /admin.
export function LogoutButton({ className, label = "Deconectează-te" }: { className?: string; label?: string }) {
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function logout() {
    setPending(true);
    // A refusal throws. Still signed in then, so say so instead of going home.
    const ok = await authClient.signOut().then(({ error }) => !error, () => false);
    if (!ok) { setFailed(true); setPending(false); return; }
    window.location.href = "/"; // hard nav: fully reset client state
  }

  return (
    <button type="button" className={className} onClick={logout} disabled={pending}>
      {pending ? "…" : failed ? "Nu a mers, mai încearcă" : label}
    </button>
  );
}
