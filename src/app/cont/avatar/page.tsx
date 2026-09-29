import { getCurrentUser } from "../../lib/auth/session";
import { getPlayerByUserId } from "../../lib/db/queries/account";
import { toClientAvatarConfig } from "../../lib/avatar";
import { AccountHero, AccountTitle } from "../AccountHero";
import { AvatarEditor } from "../AvatarEditor";

export const dynamic = "force-dynamic";
export const metadata = { title: "Editează avatarul", robots: { index: false } };

export default async function AvatarPage() {
  const user = await getCurrentUser();
  if (!user) return null;

  const player = await getPlayerByUserId(user.id);
  const avatarConfig = toClientAvatarConfig(player?.avatarConfig);

  return (
    <>
      <AccountHero>
        <AccountTitle title="Avatarul tău" />
      </AccountHero>
      <div className="ac-body">
        <AvatarEditor initialConfig={avatarConfig} />
      </div>
    </>
  );
}
