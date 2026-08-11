import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import { requireUser } from "../../../lib/auth/session";
import { authorizeUrl, discordConfigured } from "../../../lib/discordOAuth";
import { oauthOrigin } from "../../../lib/oauth-origin";

export async function GET(req: NextRequest) {
  await requireUser(); // trebuie să fii logat ca să legi Discord
  const origin = oauthOrigin(req.nextUrl.origin);
  if (!discordConfigured()) {
    return NextResponse.redirect(`${origin}/cont/setari?discord=neconfigurat#conexiuni`);
  }
  const state = crypto.randomUUID();
  (await cookies()).set("discord_oauth_state", state, {
    httpOnly: true,
    sameSite: "lax",
    secure: origin.startsWith("https"),
    maxAge: 600,
    path: "/",
  });
  return NextResponse.redirect(authorizeUrl(origin, state));
}
