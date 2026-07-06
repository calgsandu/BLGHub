import {
  pgTable, pgEnum, serial, integer, text, boolean,
  timestamp, jsonb, primaryKey, unique, check,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import type { AvatarConfig } from "../avatar";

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
});

export const teamMembers = pgTable("team_members", {
  teamId: integer("team_id").notNull().references(() => teams.id, { onDelete: "cascade" }),
  playerId: integer("player_id").notNull().references(() => players.id, { onDelete: "cascade" }),
  role: text("role", { enum: ["captain", "player", "sub"] }).notNull().default("player"),
  status: text("status", { enum: ["invited", "active"] }).notNull().default("active"),
}, (t) => [primaryKey({ columns: [t.teamId, t.playerId] })]);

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
});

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
});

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
});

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
});

export const matchParticipants = pgTable("match_participants", {
  id: serial("id").primaryKey(),
  matchId: integer("match_id").notNull().references(() => matches.id, { onDelete: "cascade" }),
  entryId: integer("entry_id").references(() => tournamentEntries.id, { onDelete: "cascade" }),
  slot: integer("slot").notNull(),
  score: integer("score"),
  placement: integer("placement"),
  points: integer("points"),
  isWinner: boolean("is_winner").notNull().default(false),
}, (t) => [unique("mp_unique_slot").on(t.matchId, t.slot)]);

export const partners = pgTable("partners", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  logoUrl: text("logo_url"),
  url: text("url"),
  tier: partnerTier("tier").notNull().default("partener"),
  sortOrder: integer("sort_order").notNull().default(0),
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
});

export const commentaryKind = pgEnum("commentary_kind", ["info", "score", "highlight"]);

export const commentary = pgTable("commentary", {
  id: serial("id").primaryKey(),
  matchId: integer("match_id").notNull().references(() => matches.id, { onDelete: "cascade" }),
  body: text("body").notNull(),
  kind: commentaryKind("kind").notNull().default("info"),
  author: text("author"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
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

export type Partner = typeof partners.$inferSelect;
export type NewPartner = typeof partners.$inferInsert;
export type PlayerRankingPoint = typeof playerRankingPoints.$inferSelect;

export type RosterRole = "captain" | "player" | "sub";
export type RosterPlayer = { nickname: string; steam: string; discord: string; role: RosterRole };
export type Registration = Omit<typeof registrations.$inferSelect, "roster"> & { roster: RosterPlayer[] };
export type NewRegistration = typeof registrations.$inferInsert;
export type RegistrationSlot = typeof registrationSlots.$inferSelect;
export type NewRegistrationSlot = typeof registrationSlots.$inferInsert;
