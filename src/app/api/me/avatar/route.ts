import { NextResponse } from "next/server";
import { getCurrentUser } from "../../../lib/auth/session";
import { getPlayerByUserId } from "../../../lib/db/queries/account";
import { toClientAvatarConfig } from "../../../lib/avatar";

// 200 with `signedIn: false` rather than a 401: the nav asks this on every page
// for anonymous visitors too, and a 401 there is just red console noise for a
// perfectly normal answer.
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ signedIn: false, avatarConfig: null });

  const player = await getPlayerByUserId(user.id);
  return NextResponse.json({ signedIn: true, avatarConfig: toClientAvatarConfig(player?.avatarConfig) });
}
