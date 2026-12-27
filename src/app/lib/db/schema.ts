import {
  pgTable, pgEnum, serial, integer, text, boolean,
  timestamp, jsonb, primaryKey, unique, check, index,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import type { AvatarConfig } from "../avatar";
import type { EmailKind, EmailPayloadMap } from "../email/types";

export const formatKind = pgEnum("format_kind", [
  "single_elim", "double_elim", "round_robin", "groups_ko", "swiss", "br_points",
]);
export const tournamentStatus = pgEnum("tournament_status", [
  "open", "closing", "full", "past",
]);
export const tournamentMode = pgEnum("tournament_mode", ["team", "solo"]);
export const scoreMode = pgEnum("score_mode", ["score", "winner_only"]);
export const matchBracket = pgEnum("match_bracket", ["winners", "losers", "group", "final"]);
export const matchStatus = pgEnum("match_status", ["pending", "live", "done"]);
export const partnerTier = pgEnum("partner_tier", ["principal", "media", "partener"]);

export const games = pgTable("games", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  short: text("short").notNull(),
  steamAppId: integer("steam_app_id"),
  imageUrl: text("image_url"),
  tint: text("tint").notNull(),
  tag: text("tag").notNull(),
  live: boolean("live").notNull().default(false),
  posY: text("pos_y").notNull().default("20%"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const players = pgTable("players", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  gamertag: text("gamertag"),
  avatarUrl: text("avatar_url"),
  avatarConfig: jsonb("avatar_config").$type<AvatarConfig>(),
  country: text("country"),
  faceitNickname: text("faceit_nickname"),
  faceitElo: integer("faceit_elo"),
  faceitSkillLevel: integer("faceit_skill_level"),
  faceitId: text("faceit_id").unique(),
  slug: text("slug").unique(),
  userId: text("user_id").unique(),
  email: text("email").unique(),
  phone: text("phone"),
  discord: text("discord"),
  notificationsSeenAt: timestamp("notifications_seen_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const teams = pgTable("teams", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  tag: text("tag"),
  logoUrl: text("logo_url"),
  captainPlayerId: integer("captain_player_id").references(() => players.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("teams_captain_idx").on(t.captainPlayerId)]);

export const teamMembers = pgTable("team_members", {
  teamId: integer("team_id").notNull().references(() => teams.id, { onDelete: "cascade" }),
  playerId: integer("player_id").notNull().references(() => players.id, { onDelete: "cascade" }),
  role: text("role", { enum: ["captain", "player", "sub"] }).notNull().default("player"),
  status: text("status", { enum: ["invited", "active"] }).notNull().default("active"),
}, (t) => [
  primaryKey({ columns: [t.teamId, t.playerId] }),
  // The PK leads with team_id, so "which teams is this player in?" (getMyTeams,
  // every /cont render) has no usable index without this one.
  index("team_members_player_idx").on(t.playerId),
]);

export const tournamentFormats = pgTable("tournament_formats", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  kind: formatKind("kind").notNull(),
  params: jsonb("params").notNull().default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type PodiumEntry = { place: number; name: string; detail?: string };
export type GalleryItem = { url: string; caption?: string };
export type BracketMatch = { a: string; b: string; sa: number | string; sb: number | string };
export type BracketRound = { label: string; matches: BracketMatch[] };
export type BracketData = { rounds: BracketRound[] };

export const tournaments = pgTable("tournaments", {
  id: serial("id").primaryKey(),
  gameId: integer("game_id").notNull().references(() => games.id),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  description: text("description"),
  startsAt: timestamp("starts_at", { withTimezone: true }),
  prize: text("prize"),
  maxSlots: integer("max_slots"),
  status: tournamentStatus("status").notNull().default("open"),
  mode: tournamentMode("mode").notNull(),
  scoreMode: scoreMode("score_mode").notNull().default("score"),
  // Turneele de dinaintea lansării platformei rămân în arhivă cu jucători și
  // rezultate, dar nu alimentează clasamentul: acesta pornește de la zero.
  countsForRanking: boolean("counts_for_ranking").notNull().default(true),
  formatId: integer("format_id").references(() => tournamentFormats.id),
  winnerPlayerId: integer("winner_player_id").references(() => players.id),
  winnerTeamId: integer("winner_team_id").references(() => teams.id),
  faceitChampionshipId: text("faceit_championship_id"),
  faceitGameKey: text("faceit_game_key"),
  checkinOpensAt: timestamp("checkin_opens_at", { withTimezone: true }),
  checkinClosesAt: timestamp("checkin_closes_at", { withTimezone: true }),
  rosterLockAt: timestamp("roster_lock_at", { withTimezone: true }),
  requireFaceitLinked: boolean("require_faceit_linked").notNull().default(false),
  minFaceitLevel: integer("min_faceit_level"),
  rosterMin: integer("roster_min"),
  rosterMax: integer("roster_max"),
  subsMax: integer("subs_max"),
  location: text("location"),
  imageUrl: text("image_url"),
  entryFee: text("entry_fee"),
  participants: integer("participants"),
  podium: jsonb("podium").$type<PodiumEntry[]>().notNull().default([]),
  gallery: jsonb("gallery").$type<GalleryItem[]>().notNull().default([]),
  recap: text("recap"),
  bracketData: jsonb("bracket_data").$type<BracketData>(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("tournaments_game_idx").on(t.gameId),
  index("tournaments_format_idx").on(t.formatId),
]);

export const tournamentEntries = pgTable("tournament_entries", {
  id: serial("id").primaryKey(),
  tournamentId: integer("tournament_id").notNull().references(() => tournaments.id, { onDelete: "cascade" }),
  playerId: integer("player_id").references(() => players.id, { onDelete: "cascade" }),
  teamId: integer("team_id").references(() => teams.id, { onDelete: "cascade" }),
  seed: integer("seed"),
}, (t) => [
  check("entry_one_participant", sql`(${t.playerId} is null) <> (${t.teamId} is null)`),
  unique("entry_unique_player").on(t.tournamentId, t.playerId),
  unique("entry_unique_team").on(t.tournamentId, t.teamId),
  // Both uniques lead with tournament_id; these cover the reverse lookups.
  index("entries_player_idx").on(t.playerId),
  index("entries_team_idx").on(t.teamId),
]);

export const registrationStatus = pgEnum("registration_status", ["pending", "approved", "rejected"]);
export const registrationState = pgEnum("registration_state", [
  "draft", "complete", "pending", "approved", "rejected", "waitlisted", "checked_in", "no_show",
]);

export const registrations = pgTable("registrations", {
  id: serial("id").primaryKey(),
  tournamentId: integer("tournament_id").notNull().references(() => tournaments.id, { onDelete: "cascade" }),
  mode: tournamentMode("mode").notNull(),
  status: registrationStatus("status").notNull().default("pending"),
  // Mașina de stări nouă; `status` rămâne pt. compat cu adminul istoric.
  state: registrationState("state").notNull().default("pending"),
  inviteToken: text("invite_token").unique(),
  waitlistPosition: integer("waitlist_position"),
  checkedInAt: timestamp("checked_in_at", { withTimezone: true }),
  userId: text("user_id"),
  playerId: integer("player_id").references(() => players.id, { onDelete: "set null" }),
  teamId: integer("team_id").references(() => teams.id, { onDelete: "set null" }),
  // Team mode (null for solo)
  teamName: text("team_name"),
  teamTag: text("team_tag"),
  teamLogoUrl: text("team_logo_url"),
  // Captain / contact (for solo, captainName == the player)
  captainName: text("captain_name").notNull(),
  contactEmail: text("contact_email").notNull(),
  contactPhone: text("contact_phone"),
  contactDiscord: text("contact_discord"),
  // Roster: [{ nickname, steam, discord, role: "captain" | "player" | "sub" }]
  roster: jsonb("roster").notNull().default([]),
  rulesAccepted: boolean("rules_accepted").notNull().default(false),
  // Review
  approvedEntryId: integer("approved_entry_id").references(() => tournamentEntries.id, { onDelete: "set null" }),
  rejectReason: text("reject_reason"),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("registrations_tournament_idx").on(t.tournamentId),
  index("registrations_player_idx").on(t.playerId),
  index("registrations_team_idx").on(t.teamId),
  // One enrollment per account and per team; the first also serves
  // getEnrollmentForUser(tournamentId, userId) on every enrollment page render.
  unique("registrations_unique_user").on(t.tournamentId, t.userId),
  unique("registrations_unique_team").on(t.tournamentId, t.teamId),
]);

export const registrationSlots = pgTable("registration_slots", {
  id: serial("id").primaryKey(),
  registrationId: integer("registration_id").notNull().references(() => registrations.id, { onDelete: "cascade" }),
  role: text("role", { enum: ["captain", "player", "sub"] }).notNull().default("player"),
  playerId: integer("player_id").references(() => players.id, { onDelete: "set null" }),
  userId: text("user_id"),
  nickname: text("nickname"),
  faceitNickname: text("faceit_nickname"),
  faceitElo: integer("faceit_elo"),
  faceitLevel: integer("faceit_level"),
  discord: text("discord"),
  confirmedAt: timestamp("confirmed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  // Leads with registration_id, so it also covers "all slots of this roster".
  unique("slots_unique_player").on(t.registrationId, t.playerId),
  index("slots_player_idx").on(t.playerId),
]);

export const matches = pgTable("matches", {
  id: serial("id").primaryKey(),
  tournamentId: integer("tournament_id").notNull().references(() => tournaments.id, { onDelete: "cascade" }),
  round: integer("round").notNull(),
  roundLabel: text("round_label"),
  bracket: matchBracket("bracket").notNull().default("winners"),
  position: integer("position").notNull(),
  bestOf: integer("best_of").notNull().default(1),
  status: matchStatus("status").notNull().default("pending"),
  winnerEntryId: integer("winner_entry_id").references(() => tournamentEntries.id, { onDelete: "set null" }),
  nextMatchId: integer("next_match_id"),
  nextSlot: integer("next_slot"),
  loserNextMatchId: integer("loser_next_match_id"),
  loserNextSlot: integer("loser_next_slot"),
  streamUrl: text("stream_url"),
  startsAt: timestamp("starts_at", { withTimezone: true }),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("matches_tournament_idx").on(t.tournamentId),
  index("matches_winner_entry_idx").on(t.winnerEntryId),
]);

export const matchParticipants = pgTable("match_participants", {
  id: serial("id").primaryKey(),
  matchId: integer("match_id").notNull().references(() => matches.id, { onDelete: "cascade" }),
  entryId: integer("entry_id").references(() => tournamentEntries.id, { onDelete: "cascade" }),
  slot: integer("slot").notNull(),
  score: integer("score"),
  placement: integer("placement"),
  points: integer("points"),
  isWinner: boolean("is_winner").notNull().default(false),
}, (t) => [
  // match_id is already covered as the leading column of mp_unique_slot.
  unique("mp_unique_slot").on(t.matchId, t.slot),
  index("mp_entry_idx").on(t.entryId),
]);

export const partners = pgTable("partners", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  logoUrl: text("logo_url"),
  url: text("url"),
  tier: partnerTier("tier").notNull().default("partener"),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// Roster-ul oficial BLG Hub (pagina /echipa), administrat din /admin/roster.
export const rosterMembers = pgTable("roster_members", {
  id: serial("id").primaryKey(),
  handle: text("handle").notNull().unique(),
  name: text("name").notNull(),
  role: text("role").notNull(),
  game: text("game").notNull().default("CS2"),
  initials: text("initials").notNull(),
  accent: text("accent").notNull().default("#6B5797"),
  status: text("status"),
  // Poză detourată (fundal scos), servită din /public/roster. Gol = cardul cade
  // înapoi pe inițiale.
  photoUrl: text("photo_url"),
  // Descriere scurtă a jucătorului, afișată pe spatele cardului.
  bio: text("bio"),
  // Nickname exact de pe FACEIT (case-sensitive) — sursa statisticilor live de
  // pe cardul din /echipa. Gol = cardul arată doar `status`.
  faceitNickname: text("faceit_nickname"),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// Articole blog / recap-uri, administrate din /admin/blog.
export const posts = pgTable("posts", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  tag: text("tag").notNull().default("RECAP"),
  gameSlug: text("game_slug"),
  excerpt: text("excerpt").notNull(),
  // paragrafe separate prin linie goală
  body: text("body").notNull(),
  imageUrl: text("image_url"),
  readMinutes: integer("read_minutes"),
  publishedAt: timestamp("published_at", { withTimezone: true }).notNull().defaultNow(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const playerRankingPoints = pgTable("player_ranking_points", {
  id: serial("id").primaryKey(),
  playerId: integer("player_id").notNull().references(() => players.id, { onDelete: "cascade" }),
  tournamentId: integer("tournament_id").notNull().references(() => tournaments.id, { onDelete: "cascade" }),
  gameId: integer("game_id").notNull().references(() => games.id),
  points: integer("points").notNull(),
  placement: integer("placement").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("ranking_player_idx").on(t.playerId),
  index("ranking_tournament_idx").on(t.tournamentId),
  index("ranking_game_idx").on(t.gameId),
]);

export const commentaryKind = pgEnum("commentary_kind", ["info", "score", "highlight"]);

export const commentary = pgTable("commentary", {
  id: serial("id").primaryKey(),
  matchId: integer("match_id").notNull().references(() => matches.id, { onDelete: "cascade" }),
  body: text("body").notNull(),
  kind: commentaryKind("kind").notNull().default("info"),
  author: text("author"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("commentary_match_idx").on(t.matchId)]);
export type Commentary = typeof commentary.$inferSelect;

export type Match = typeof matches.$inferSelect;
export type MatchParticipant = typeof matchParticipants.$inferSelect;

export type Game = typeof games.$inferSelect;
export type NewGame = typeof games.$inferInsert;
export type Player = typeof players.$inferSelect;
export type Team = typeof teams.$inferSelect;
export type TournamentFormat = typeof tournamentFormats.$inferSelect;
export type Tournament = typeof tournaments.$inferSelect;
export type TournamentEntry = typeof tournamentEntries.$inferSelect;

export type RosterMember = typeof rosterMembers.$inferSelect;
export type Post = typeof posts.$inferSelect;

export type Partner = typeof partners.$inferSelect;
export type NewPartner = typeof partners.$inferInsert;
export type PlayerRankingPoint = typeof playerRankingPoints.$inferSelect;

export type RosterRole = "captain" | "player" | "sub";
export type RosterPlayer = { nickname: string; steam: string; discord: string; role: RosterRole };
export type Registration = Omit<typeof registrations.$inferSelect, "roster"> & { roster: RosterPlayer[] };
export type NewRegistration = typeof registrations.$inferInsert;
export type RegistrationSlot = typeof registrationSlots.$inferSelect;
export type NewRegistrationSlot = typeof registrationSlots.$inferInsert;

export const newsletterSubscriptions = pgTable("newsletter_subscriptions", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  status: text("status", { enum: ["pending", "active", "unsubscribed", "suppressed"] })
    .notNull()
    .default("pending"),
  confirmationTokenHash: text("confirmation_token_hash"),
  confirmationExpiresAt: timestamp("confirmation_expires_at", { withTimezone: true }),
  consentedAt: timestamp("consented_at", { withTimezone: true }),
  unsubscribedAt: timestamp("unsubscribed_at", { withTimezone: true }),
  source: text("source").notNull().default("homepage"),
  resendContactId: text("resend_contact_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const emailPreferences = pgTable("email_preferences", {
  playerId: integer("player_id")
    .primaryKey()
    .references(() => players.id, { onDelete: "cascade" }),
  teamInvites: boolean("team_invites").notNull().default(true),
  tournamentUpdates: boolean("tournament_updates").notNull().default(true),
  checkinReminders: boolean("checkin_reminders").notNull().default(true),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const emailOutbox = pgTable("email_outbox", {
  id: serial("id").primaryKey(),
  kind: text("kind").$type<EmailKind>().notNull(),
  recipient: text("recipient").notNull(),
  payload: jsonb("payload").$type<EmailPayloadMap[EmailKind]>().notNull(),
  idempotencyKey: text("idempotency_key").notNull().unique(),
  status: text("status", { enum: ["pending", "processing", "sent", "failed", "cancelled"] })
    .notNull()
    .default("pending"),
  attempts: integer("attempts").notNull().default(0),
  nextAttemptAt: timestamp("next_attempt_at", { withTimezone: true }).notNull().defaultNow(),
  lastError: text("last_error"),
  resendEmailId: text("resend_email_id").unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  sentAt: timestamp("sent_at", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  // Drives the cron claim: filter on status, order by next_attempt_at.
  index("outbox_claim_idx").on(t.status, t.nextAttemptAt),
]);

export const contactMessages = pgTable("contact_messages", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  topic: text("topic").notNull(),
  message: text("message").notNull(),
  status: text("status", { enum: ["received", "notified", "failed"] })
    .notNull()
    .default("received"),
  notificationOutboxId: integer("notification_outbox_id").references(() => emailOutbox.id, {
    onDelete: "set null",
  }),
  acknowledgmentOutboxId: integer("acknowledgment_outbox_id").references(() => emailOutbox.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const publicActionRateLimits = pgTable(
  "public_action_rate_limits",
  {
    id: serial("id").primaryKey(),
    scope: text("scope", {
      enum: [
        "newsletter", "contact", "auth-reset", "auth-verification",
        "auth-signin", "auth-signup", "team-invite", "team-edit", "enrollment", "upload",
      ],
    }).notNull(),
    fingerprintHash: text("fingerprint_hash").notNull(),
    windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
    count: integer("count").notNull().default(1),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    unique("rate_limit_scope_fingerprint_window").on(
      table.scope,
      table.fingerprintHash,
      table.windowStart,
    ),
  ],
);

export const emailWebhookEvents = pgTable("email_webhook_events", {
  id: serial("id").primaryKey(),
  svixId: text("svix_id").notNull().unique(),
  type: text("type").notNull(),
  resendEmailId: text("resend_email_id"),
  resendContactId: text("resend_contact_id"),
  providerCreatedAt: timestamp("provider_created_at", { withTimezone: true }).notNull(),
  processedAt: timestamp("processed_at", { withTimezone: true }).notNull().defaultNow(),
});

export type NewsletterSubscription = typeof newsletterSubscriptions.$inferSelect;
export type EmailPreference = typeof emailPreferences.$inferSelect;
export type EmailOutboxItem = typeof emailOutbox.$inferSelect;
export type ContactMessage = typeof contactMessages.$inferSelect;
