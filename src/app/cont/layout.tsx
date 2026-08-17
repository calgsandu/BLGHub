import Link from "next/link";
import { ArrowUpRight, Crown } from "lucide-react";
import { requireUser, isAdminUser } from "../lib/auth/session";
import { createOrLinkPlayer } from "../lib/auth/player";
import { LogoutButton } from "../components/LogoutButton";
import { AccountNav } from "./AccountNav";
import { queueWelcomeEmail } from "../lib/email/events";

export default async function ContLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser(); // redirect → /autentificare dacă nu e logat
  // Ensure a players row exists for this account. Email signup creates one, but
  // Google sign-in and pre-existing accounts don't — without this, the whole
  // /cont area sees a null player (no teams, no stats, "profil negăsit"). Idempotent.
  await createOrLinkPlayer(user.id, user.email, user.name ?? user.email);
  await queueWelcomeEmail(user).catch(() => undefined);
  // Same source of truth as requireAdmin: role in neon_auth.user, or the
  // ADMIN_EMAILS bootstrap. Keying the link on the email alone hid it from
  // everyone granted admin from /admin/utilizatori.
  const showAdminLink = await isAdminUser(user);
  return (
    <div className="aw-shell">
      <header className="aw-commandbar">
        <Link href="/" className="aw-command-home">
          BLG HUB <ArrowUpRight size={13} aria-hidden />
        </Link>
        <span className="aw-command-id">PLAYER://{user.name || user.email}</span>
        <div className="aw-command-actions">
          {showAdminLink && (
            <Link href="/admin" className="aw-utility-link">
              <Crown size={13} aria-hidden /> Admin
            </Link>
          )}
          <LogoutButton className="aw-utility-link" label="Ieșire" />
        </div>
      </header>
      <AccountNav />
      <div className="aw-content">{children}</div>
    </div>
  );
}
