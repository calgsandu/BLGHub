import { NextResponse, type NextRequest } from "next/server";
import { requireUser } from "../../../lib/auth/session";
import { authorizeUrl, faceitOAuthConfigured, makePkce, oauthOrigin } from "../../../lib/faceitOAuth";

export async function GET(req: NextRequest) {
  await requireUser(); // trebuie să fii logat ca să legi FACEIT
  const origin = oauthOrigin(req.nextUrl.origin);
  if (!faceitOAuthConfigured()) {
    return NextResponse.redirect(`${origin}/cont/setari?faceit=neconfigurat#conexiuni`);
  }
  const state = crypto.randomUUID();
  const { verifier, challenge } = makePkce();
  const opts = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: origin.startsWith("https"),
    maxAge: 600,
    path: "/",
  };
  const response = NextResponse.redirect(authorizeUrl(origin, state, challenge));
  response.cookies.set("faceit_oauth_state", state, opts);
  response.cookies.set("faceit_oauth_verifier", verifier, opts);
  return response;
}
