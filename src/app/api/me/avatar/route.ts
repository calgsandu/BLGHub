import { NextResponse } from "next/server";
import { getCurrentUser } from "../../../lib/auth/session";
import { getPlayerByUserId } from "../../../lib/db/queries/account";
import { toClientAvatarConfig } from "../../../lib/avatar";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ avatarConfig: null }, { status: 401 });

  const player = await getPlayerByUserId(user.id);
  return NextResponse.json({ avatarConfig: toClientAvatarConfig(player?.avatarConfig) });
}
