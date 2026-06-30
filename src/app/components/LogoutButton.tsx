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

  async function logout() {
    setPending(true);
    await authClient.signOut();
    window.location.href = "/"; // hard nav: fully reset client state
  }

  return (
    <button type="button" className={className} onClick={logout} disabled={pending}>
      {pending ? "…" : label}
    </button>
  );
}
