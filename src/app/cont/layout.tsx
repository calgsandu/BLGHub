import { requireUser } from "../lib/auth/session";
import { createOrLinkPlayer } from "../lib/auth/player";

export default async function ContLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser(); // redirect → /autentificare dacă nu e logat
  // Ensure a players row exists for this account. Email signup creates one, but
  // Google sign-in and pre-existing accounts don't — without this, the whole
  // /cont area sees a null player (no teams, no stats, "profil negăsit"). Idempotent.
  await createOrLinkPlayer(user.id, user.email, user.name ?? user.email);
  return <>{children}</>;
}
