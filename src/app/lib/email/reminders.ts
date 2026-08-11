import { and, eq, gt, isNull, lte } from "drizzle-orm";
import { registrations, tournaments } from "../db/schema";
import { queueRegistrationEvent } from "./events";

export type DueCheckinRegistration = {
  registrationId: number;
  checkinOpensAt: Date;
  checkinClosesAt: Date;
};

export async function loadDueCheckinRegistrations(now: Date): Promise<DueCheckinRegistration[]> {
  const { db } = await import("../db");
  return db
    .select({
      registrationId: registrations.id,
      checkinOpensAt: tournaments.checkinOpensAt,
      checkinClosesAt: tournaments.checkinClosesAt,
    })
    .from(registrations)
    .innerJoin(tournaments, eq(registrations.tournamentId, tournaments.id))
    .where(and(
      eq(registrations.state, "approved"),
      isNull(registrations.checkedInAt),
      lte(tournaments.checkinOpensAt, now),
      gt(tournaments.checkinClosesAt, now),
    )) as Promise<DueCheckinRegistration[]>;
}

export async function enqueueDueCheckinReminders(
  now = new Date(),
  dependencies: {
    loadDue?: (now: Date) => Promise<DueCheckinRegistration[]>;
    queue?: typeof queueRegistrationEvent;
  } = {},
): Promise<number> {
  const loadDue = dependencies.loadDue ?? loadDueCheckinRegistrations;
  const queue = dependencies.queue ?? queueRegistrationEvent;
  const due = await loadDue(now);
  let queued = 0;

  for (const registration of due) {
    await queue("checkin-open", registration.registrationId, registration.checkinOpensAt.toISOString());
    queued++;

    const remainingMs = registration.checkinClosesAt.getTime() - now.getTime();
    if (remainingMs > 0 && remainingMs <= 60 * 60_000) {
      await queue("checkin-reminder", registration.registrationId, registration.checkinClosesAt.toISOString());
      queued++;
    }
  }

  return queued;
}
