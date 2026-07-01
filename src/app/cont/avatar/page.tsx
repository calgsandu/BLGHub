import Link from "next/link";
import { getCurrentUser } from "../../lib/auth/session";
import { getPlayerByUserId } from "../../lib/db/queries/account";
import { toClientAvatarConfig } from "../../lib/avatar";
import { AvatarEditor } from "../AvatarEditor";

export const dynamic = "force-dynamic";
export const metadata = { title: "Editează avatarul - BLG Hub" };

export default async function AvatarPage() {
  const user = await getCurrentUser();
  if (!user) return null; // layout garantează sesiune

  const player = await getPlayerByUserId(user.id);
  const avatarConfig = toClientAvatarConfig(player?.avatarConfig);

  return (
    <>
      <section className="page-hero account-page-hero">
        <h1>Editează <span className="accent">avatarul</span></h1>
      </section>

      <div className="acc">
        <Link href="/cont" className="acc-cardlink">← Înapoi la cont</Link>
        <AvatarEditor initialConfig={avatarConfig} />
      </div>
    </>
  );
}
