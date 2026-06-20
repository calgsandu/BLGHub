import { auth } from "../../../lib/auth/server";

// Proxies all Neon Auth (Better Auth) requests from the client to the Neon Auth server.
export const { GET, POST } = auth.handler();
