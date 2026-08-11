import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import { requireUser } from "../../../lib/auth/session";
import { getPlayerByUserId, updatePlayerDiscord } from "../../../lib/db/queries/account";
import { discordDisplayName, exchangeCode, fetchDiscordUser } from "../../../lib/discordOAuth";
import { oauthOrigin } from "../../../lib/oauth-origin";

export async function GET(req: NextRequest) {
  const user = await requireUser();
  const origin = oauthOrigin(req.nextUrl.origin);
  const done = (status: string) => NextResponse.redirect(`${origin}/cont/setari?discord=${status}#conexiuni`);

  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");
  const jar = await cookies();
  const expected = jar.get("discord_oauth_state")?.value;
  jar.delete("discord_oauth_state");

  if (!code || !state || !expected || state !== expected) return done("esec");

  const token = await exchangeCode(origin, code);
  if (!token) return done("esec");
  const du = await fetchDiscordUser(token);
  if (!du) return done("esec");

  const player = await getPlayerByUserId(user.id);
  if (!player) return done("esec");

  await updatePlayerDiscord(player.id, discordDisplayName(du));
  return done("conectat");
}
