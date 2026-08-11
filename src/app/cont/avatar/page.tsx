import { getCurrentUser } from "../../lib/auth/session";
import { getPlayerByUserId } from "../../lib/db/queries/account";
import { toClientAvatarConfig } from "../../lib/avatar";
import { AccountPageHeader } from "../AccountPageHeader";
import { AvatarEditor } from "../AvatarEditor";

export const dynamic = "force-dynamic";
export const metadata = { title: "Editează avatarul - BLG Hub", robots: { index: false } };

export default async function AvatarPage() {
  const user = await getCurrentUser();
  if (!user) return null;

  const player = await getPlayerByUserId(user.id);
  const avatarConfig = toClientAvatarConfig(player?.avatarConfig);

  return (
    <div className="aw-page aw-avatar-page">
      <AccountPageHeader
        index="03 / PLAYER MODEL"
        title="Avatar studio"
        description="Reglează semnalul vizual care te reprezintă în BLG Hub."
      />
      <AvatarEditor initialConfig={avatarConfig} />
    </div>
  );
}
