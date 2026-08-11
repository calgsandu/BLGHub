import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import { getCurrentUser } from "../../../lib/auth/session";
import { claimLegacyPlayerByFaceit } from "../../../lib/auth/player";
import { getPlayerByUserId, updatePlayerFaceit } from "../../../lib/db/queries/account";
import { getPlayer } from "../../../lib/faceit/client";
import { exchangeCode, fetchUserInfo, oauthOrigin } from "../../../lib/faceitOAuth";

export async function GET(req: NextRequest) {
  const origin = oauthOrigin(req.nextUrl.origin);
  const done = (status: string) => {
    const response = NextResponse.redirect(`${origin}/cont/setari?faceit=${status}#conexiuni`);
    response.cookies.delete("faceit_oauth_state");
    response.cookies.delete("faceit_oauth_verifier");
    return response;
  };

  const user = await getCurrentUser();
  if (!user) {
    const response = NextResponse.redirect(`${origin}/autentificare?tab=login&faceit=sesiune`);
    response.cookies.delete("faceit_oauth_state");
    response.cookies.delete("faceit_oauth_verifier");
    return response;
  }

  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");
  const jar = await cookies();
  const expectedState = jar.get("faceit_oauth_state")?.value;
  const verifier = jar.get("faceit_oauth_verifier")?.value;

  if (!code || !state) return done("callback");
  if (!expectedState || !verifier || state !== expectedState) return done("state");

  const token = await exchangeCode(origin, code, verifier);
  if (!token) return done("token");
  const info = await fetchUserInfo(token);
  if (!info) return done("userinfo");

  const player = await getPlayerByUserId(user.id);
  if (!player) return done("profil");

  // Îmbogățește cu elo/level din Data API folosind guid-ul verificat.
  const fp = await getPlayer(info.guid);
  const cs2 = fp?.games?.["cs2"];
  const nickname = info.nickname || fp?.nickname || "";
  try {
    // OAuth a dovedit identitatea: dacă există un profil istoric nerevendicat
    // cu acest guid/nickname, contul îl preia cu tot cu palmares.
    const playerId = await claimLegacyPlayerByFaceit(player.id, info.guid, nickname);
    await updatePlayerFaceit(playerId, {
      faceitId: info.guid,
      faceitNickname: nickname,
      faceitElo: cs2?.faceit_elo ?? null,
      faceitSkillLevel: cs2?.skill_level ?? null,
    });
    return done(playerId === player.id ? "conectat" : "recuperat");
  } catch {
    // faceit_id unic: alt cont l-a legat deja.
    return done("duplicat");
  }
}
