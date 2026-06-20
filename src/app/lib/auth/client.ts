"use client";

import { createAuthClient } from "@neondatabase/auth/next";

/** Browser-side Neon Auth client. Talks to the API route at /api/auth/[...path]. */
export const authClient = createAuthClient();
