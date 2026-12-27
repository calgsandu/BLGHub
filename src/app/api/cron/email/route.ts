import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { processEmailOutbox } from "../../../lib/email/outbox";
import { deleteExpiredRateLimits } from "../../../lib/email/rate-limit";
import { enqueueDueCheckinReminders } from "../../../lib/email/reminders";

export const dynamic = "force-dynamic";

// Scheduled by netlify/functions/cron-email.mts. Transactional mail does not depend
// on this: enqueueEmail sends inline. The cron covers retrying failures, queueing
// check-in reminders and pruning rate limits.

function secretsMatch(actual: string, expected: string): boolean {
  const actualDigest = createHash("sha256").update(actual).digest();
  const expectedDigest = createHash("sha256").update(expected).digest();
  return timingSafeEqual(actualDigest, expectedDigest);
}

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET?.trim() ?? "";
  const authorization = request.headers.get("authorization") ?? "";
  if (!secret || !secretsMatch(authorization, `Bearer ${secret}`)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const queuedReminders = await enqueueDueCheckinReminders(now);
  const outbox = await processEmailOutbox({ limit: 25, now });
  await deleteExpiredRateLimits(new Date(now.getTime() - 7 * 24 * 60 * 60_000));

  return NextResponse.json({
    queuedReminders,
    processed: outbox.claimed,
    sent: outbox.sent,
    failed: outbox.failed,
  });
}
