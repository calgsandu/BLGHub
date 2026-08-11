import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { processEmailOutbox } from "../../../lib/email/outbox";
import { deleteExpiredRateLimits } from "../../../lib/email/rate-limit";
import { enqueueDueCheckinReminders } from "../../../lib/email/reminders";

export const dynamic = "force-dynamic";

// Scheduled from vercel.json. The Hobby plan allows one run per day, which is why
// the schedule is `0 9 * * *` and not every ten minutes.
//
// Transactional mail does not depend on this: enqueueEmail sends inline. The cron
// covers retrying failures, queueing check-in reminders and pruning rate limits —
// and check-in reminders do need finer granularity than a day. Either shorten the
// schedule on Pro, or point an external scheduler at this route with the
// CRON_SECRET bearer token.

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
