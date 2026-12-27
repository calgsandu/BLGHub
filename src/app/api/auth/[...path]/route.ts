import { auth } from "../../../lib/auth/server";
import { checkPublicRateLimit } from "../../../lib/email/rate-limit";
import { requestIp } from "../../../lib/request-ip";

/**
 * Everything the browser client calls, and nothing else. Upstream also serves
 * sign-in, sign-up, password reset and verification mail, which only our server
 * actions rate-limit, plus the whole admin and organization API: forwarding them
 * would hand out unlimited password guesses and unlimited mail to any address.
 */
const ALLOWED = new Set([
  "GET get-session",
  "POST sign-in/social",
  "POST sign-out",
  "POST change-password",
]);

async function handle(request: Request, context: { params: Promise<{ path: string[] }> }) {
  const path = (await context.params).path.join("/");
  if (!ALLOWED.has(`${request.method} ${path}`)) {
    return Response.json({ message: "Not found" }, { status: 404 });
  }

  // A stolen session must not become a way to guess the account's password.
  if (path === "change-password") {
    const allowed = await checkPublicRateLimit({
      scope: "auth-signin",
      identifiers: [`change-password:${await requestIp()}`],
      limit: 10,
    }).catch(() => true);
    if (!allowed) {
      return Response.json(
        { message: "Prea multe încercări. Așteaptă câteva minute și reîncearcă." },
        { status: 429 },
      );
    }
  }

  return auth.handler()[request.method as "GET" | "POST"](request, context);
}

export { handle as GET, handle as POST };
