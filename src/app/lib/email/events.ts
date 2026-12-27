import { checkinWindow } from "../tournament/checkin";
import { getEmailConfig } from "./config";
import { enqueueEmail } from "./outbox";
import {
  getEmailPreferences,
  type PlayerEmailPreferences,
} from "./preferences";
import type { EmailKind, EmailQueueInput } from "./types";
import { eq } from "drizzle-orm";
import { registrations, tournaments } from "../db/schema";

/** Emailul nu oprește acțiunea, dar un eșec tăcut ar ascunde un env greșit sau o coadă picată. */
export function logEmailFailure(error: unknown): void {
  // Mesajul Drizzle conține parametrii (email, nume); cauza Postgres nu.
  const e = error as Error & { cause?: Error };
  console.error("[email] nu a intrat în coadă:", (e.cause ?? e).message);
}

type QueueEmail = <K extends EmailKind>(input: EmailQueueInput<K>) => Promise<{ id: number; inserted: boolean }>;

export async function queueWelcomeEmail(
  user: { id: string; email: string; name?: string | null },
  dependencies: { queue?: QueueEmail } = {},
): Promise<void> {
  if (!user.email) return;
  const queue = dependencies.queue ?? enqueueEmail;
  const config = getEmailConfig();
  await queue({
    kind: "welcome",
    recipient: user.email.trim().toLowerCase(),
    payload: {
      name: user.name?.trim() || user.email.split("@")[0],
      accountUrl: `${config.siteUrl}/cont`,
    },
    idempotencyKey: `welcome:${user.id}`,
  });
}

export async function queueTeamInvitation(
  context: {
    teamId: number;
    teamName: string;
    recipientPlayerId: number;
    recipient: string;
    recipientName: string;
  },
  dependencies: {
    queue?: QueueEmail;
    getPreferences?: (playerId: number) => Promise<PlayerEmailPreferences>;
  } = {},
): Promise<void> {
  const loadPreferences = dependencies.getPreferences ?? getEmailPreferences;
  const preferences = await loadPreferences(context.recipientPlayerId);
  if (!preferences.teamInvites) return;

  const queue = dependencies.queue ?? enqueueEmail;
  const config = getEmailConfig();
  await queue({
    kind: "team-invitation",
    recipient: context.recipient.trim().toLowerCase(),
    payload: {
      name: context.recipientName,
      teamName: context.teamName,
      teamsUrl: `${config.siteUrl}/cont/echipe`,
    },
    idempotencyKey: `team-invitation:${context.teamId}:${context.recipientPlayerId}`,
  });
}

export type TournamentEmailKind = Exclude<
  EmailKind,
  "welcome" | "newsletter-confirmation" | "contact-received" | "contact-notification" | "team-invitation"
>;

export type RegistrationEmailContext = {
  registrationId: number;
  playerId: number | null;
  recipient: string;
  name: string;
  tournamentName: string;
  tournamentUrl: string;
  startsAt: Date | null;
  checkinUrl: string;
  checkinClosesAt: Date | null;
  waitlistPosition: number | null;
  rejectReason: string | null;
  eventVersion: string;
};

export async function loadRegistrationEmailContext(
  registrationId: number,
): Promise<RegistrationEmailContext | null> {
  const { db } = await import("../db");
  const [row] = await db
    .select({
      registrationId: registrations.id,
      playerId: registrations.playerId,
      recipient: registrations.contactEmail,
      name: registrations.captainName,
      tournamentName: tournaments.name,
      tournamentSlug: tournaments.slug,
      startsAt: tournaments.startsAt,
      checkinOpensAt: tournaments.checkinOpensAt,
      checkinClosesAt: tournaments.checkinClosesAt,
      waitlistPosition: registrations.waitlistPosition,
      rejectReason: registrations.rejectReason,
      createdAt: registrations.createdAt,
      reviewedAt: registrations.reviewedAt,
      checkedInAt: registrations.checkedInAt,
    })
    .from(registrations)
    .innerJoin(tournaments, eq(registrations.tournamentId, tournaments.id))
    .where(eq(registrations.id, registrationId))
    .limit(1);
  if (!row) return null;

  const config = getEmailConfig();
  return {
    registrationId: row.registrationId,
    playerId: row.playerId,
    recipient: row.recipient,
    name: row.name,
    tournamentName: row.tournamentName,
    tournamentUrl: `${config.siteUrl}/turnee/${row.tournamentSlug}`,
    startsAt: row.startsAt,
    checkinUrl: `${config.siteUrl}/turnee/${row.tournamentSlug}/inscriere`,
    checkinClosesAt: checkinWindow(row)?.closesAt ?? null,
    waitlistPosition: row.waitlistPosition,
    rejectReason: row.rejectReason,
    eventVersion: (row.checkedInAt ?? row.reviewedAt ?? row.createdAt).toISOString(),
  };
}

export async function queueRegistrationEvent(
  kind: TournamentEmailKind,
  registrationId: number,
  suffix?: string,
): Promise<void> {
  const context = await loadRegistrationEmailContext(registrationId);
  if (!context) return;
  await queueRegistrationEventFromContext(kind, context, suffix);
}

export async function queueRegistrationEventFromContext(
  kind: TournamentEmailKind,
  context: RegistrationEmailContext,
  suffix?: string,
  dependencies: {
    queue?: QueueEmail;
    getPreferences?: (playerId: number) => Promise<PlayerEmailPreferences>;
  } = {},
): Promise<void> {
  if (!context.recipient) return;

  if (context.playerId) {
    const loadPreferences = dependencies.getPreferences ?? getEmailPreferences;
    const preferences = await loadPreferences(context.playerId);
    const isReminder = kind === "checkin-open" || kind === "checkin-reminder";
    if (isReminder ? !preferences.checkinReminders : !preferences.tournamentUpdates) return;
  }

  const base = {
    name: context.name,
    tournamentName: context.tournamentName,
    tournamentUrl: context.tournamentUrl,
    startsAt: context.startsAt?.toISOString() ?? null,
  };
  const idempotencyKey = `${kind}:${context.registrationId}:${suffix ?? context.eventVersion}`;
  const queue = dependencies.queue ?? enqueueEmail;

  switch (kind) {
    case "registration-rejected":
      await queue({
        kind,
        recipient: context.recipient,
        payload: { ...base, reason: context.rejectReason || "Înscrierea nu îndeplinește criteriile turneului." },
        idempotencyKey,
      });
      return;
    case "registration-waitlisted":
      await queue({
        kind,
        recipient: context.recipient,
        payload: { ...base, waitlistPosition: context.waitlistPosition ?? 1 },
        idempotencyKey,
      });
      return;
    case "checkin-open":
    case "checkin-reminder":
      if (!context.checkinClosesAt) return;
      await queue({
        kind,
        recipient: context.recipient,
        payload: {
          ...base,
          checkinUrl: context.checkinUrl,
          closesAt: context.checkinClosesAt.toISOString(),
        },
        idempotencyKey,
      });
      return;
    case "registration-submitted":
    case "registration-approved":
    case "registration-promoted":
    case "checkin-confirmed":
    case "registration-withdrawn":
      await queue({ kind, recipient: context.recipient, payload: base, idempotencyKey });
      return;
  }
}
