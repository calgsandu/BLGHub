import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import { requireUser } from "../../../lib/auth/session";
import { getPlayerByUserId, updatePlayerFaceit } from "../../../lib/db/queries/account";
import { getPlayer } from "../../../lib/faceit/client";
import { exchangeCode, fetchUserInfo } from "../../../lib/faceitOAuth";

export async function GET(req: NextRequest) {
  const user = await requireUser();
  const origin = req.nextUrl.origin;
  const done = (status: string) => NextResponse.redirect(`${origin}/cont?faceit=${status}#conectari`);

  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");
  const jar = await cookies();
  const expectedState = jar.get("faceit_oauth_state")?.value;
  const verifier = jar.get("faceit_oauth_verifier")?.value;
  jar.delete("faceit_oauth_state");
  jar.delete("faceit_oauth_verifier");

  if (!code || !state || !expectedState || !verifier || state !== expectedState) return done("esec");

  const token = await exchangeCode(origin, code, verifier);
  if (!token) return done("esec");
  const info = await fetchUserInfo(token);
  if (!info) return done("esec");

  const player = await getPlayerByUserId(user.id);
  if (!player) return done("esec");

  // Îmbogățește cu elo/level din Data API folosind guid-ul verificat.
  const fp = await getPlayer(info.guid);
  const cs2 = fp?.games?.["cs2"];
  try {
    await updatePlayerFaceit(player.id, {
      faceitId: info.guid,
      faceitNickname: info.nickname || fp?.nickname || "",
      faceitElo: cs2?.faceit_elo ?? null,
      faceitSkillLevel: cs2?.skill_level ?? null,
    });
  } catch {
    // faceit_id unic: alt cont l-a legat deja.
    return done("duplicat");
  }
  return done("conectat");
}
