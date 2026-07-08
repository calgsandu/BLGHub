import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import { requireUser } from "../../../lib/auth/session";
import { authorizeUrl, faceitOAuthConfigured, makePkce } from "../../../lib/faceitOAuth";

export async function GET(req: NextRequest) {
  await requireUser(); // trebuie să fii logat ca să legi FACEIT
  const origin = req.nextUrl.origin;
  if (!faceitOAuthConfigured()) {
    return NextResponse.redirect(`${origin}/cont?faceit=neconfigurat`);
  }
  const state = crypto.randomUUID();
  const { verifier, challenge } = makePkce();
  const jar = await cookies();
  const opts = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: origin.startsWith("https"),
    maxAge: 600,
    path: "/",
  };
  jar.set("faceit_oauth_state", state, opts);
  jar.set("faceit_oauth_verifier", verifier, opts);
  return NextResponse.redirect(authorizeUrl(origin, state, challenge));
}
