import { and, eq, isNull, ne } from "drizzle-orm";
import { registrations, tournaments } from "../db/schema";
import { checkinWindow, isCheckinOpen } from "../tournament/checkin";
import { queueRegistrationEvent } from "./events";

export type DueCheckinRegistration = {
  registrationId: number;
  checkinOpensAt: Date;
  checkinClosesAt: Date;
};

export async function loadDueCheckinRegistrations(now: Date): Promise<DueCheckinRegistration[]> {
  const { db } = await import("../db");
  const rows = await db
    .select({
      registrationId: registrations.id,
      startsAt: tournaments.startsAt,
      checkinOpensAt: tournaments.checkinOpensAt,
      checkinClosesAt: tournaments.checkinClosesAt,
    })
    .from(registrations)
    .innerJoin(tournaments, eq(registrations.tournamentId, tournaments.id))
    .where(and(
      eq(registrations.state, "approved"),
      isNull(registrations.checkedInAt),
      ne(tournaments.status, "past"),
    ));
  // Aproape toate turneele au fereastra dedusă din ora de start, nu scrisă în coloane:
  // se întreabă aceeași funcție pe care o folosește butonul de check-in.
  return rows.flatMap(({ registrationId, ...tournament }) => {
    const window = isCheckinOpen(tournament, now) ? checkinWindow(tournament) : null;
    return window ? [{ registrationId, checkinOpensAt: window.opensAt, checkinClosesAt: window.closesAt }] : [];
  });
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

  for (const { registrationId, checkinOpensAt, checkinClosesAt } of due) {
    const remaining = checkinClosesAt.getTime() - now.getTime();
    const length = checkinClosesAt.getTime() - checkinOpensAt.getTime();
    // Un singur email pe rulare: anunțul la deschidere, apoi reminderul în ultima
    // oră (sau în a doua jumătate, la ferestrele scurte).
    if (remaining <= Math.min(60 * 60_000, length / 2)) {
      await queue("checkin-reminder", registrationId, checkinClosesAt.toISOString());
    } else {
      await queue("checkin-open", registrationId, checkinOpensAt.toISOString());
    }
  }

  return due.length;
}
