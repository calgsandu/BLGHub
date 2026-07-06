import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getCurrentUser } from "../../lib/auth/session";
import { getPlayerByUserId } from "../../lib/db/queries/account";
import { toClientAvatarConfig } from "../../lib/avatar";
import { AvatarEditor } from "../AvatarEditor";

export const dynamic = "force-dynamic";
export const metadata = { title: "Editează avatarul - BLG Hub", robots: { index: false } };

export default async function AvatarPage() {
  const user = await getCurrentUser();
  if (!user) return null; // layout garantează sesiune

  const player = await getPlayerByUserId(user.id);
  const avatarConfig = toClientAvatarConfig(player?.avatarConfig);

  return (
    <div className="acc">
      <header className="acc-pagebar">
        <h1>Editează avatarul</h1>
        <Link href="/cont" className="acc-btn-ghost acc-btn-sm">
          <ArrowLeft size={14} aria-hidden />
          Înapoi la cont
        </Link>
      </header>
      <AvatarEditor initialConfig={avatarConfig} />
    </div>
  );
}
