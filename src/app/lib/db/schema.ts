import {
  pgTable, pgEnum, serial, integer, text, boolean,
  timestamp, jsonb, primaryKey, unique, check,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const formatKind = pgEnum("format_kind", [
  "single_elim", "double_elim", "round_robin", "groups_ko", "swiss", "br_points",
]);
export const tournamentStatus = pgEnum("tournament_status", [
  "open", "closing", "full", "past",
]);
export const tournamentMode = pgEnum("tournament_mode", ["team", "solo"]);
export const matchBracket = pgEnum("match_bracket", ["winners", "losers", "group", "final"]);
export const matchStatus = pgEnum("match_status", ["pending", "live", "done"]);

export const games = pgTable("games", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  short: text("short").notNull(),
  steamAppId: integer("steam_app_id"),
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
  country: text("country"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const teams = pgTable("teams", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  tag: text("tag"),
  logoUrl: text("logo_url"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const teamMembers = pgTable("team_members", {
  teamId: integer("team_id").notNull().references(() => teams.id, { onDelete: "cascade" }),
  playerId: integer("player_id").notNull().references(() => players.id, { onDelete: "cascade" }),
}, (t) => [primaryKey({ columns: [t.teamId, t.playerId] })]);

export const tournamentFormats = pgTable("tournament_formats", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  kind: formatKind("kind").notNull(),
  params: jsonb("params").notNull().default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const tournaments = pgTable("tournaments", {
  id: serial("id").primaryKey(),
  gameId: integer("game_id").notNull().references(() => games.id),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  startsAt: timestamp("starts_at", { withTimezone: true }),
  prize: text("prize"),
  maxSlots: integer("max_slots"),
  status: tournamentStatus("status").notNull().default("open"),
  mode: tournamentMode("mode").notNull(),
  formatId: integer("format_id").references(() => tournamentFormats.id),
  winnerPlayerId: integer("winner_player_id").references(() => players.id),
  winnerTeamId: integer("winner_team_id").references(() => teams.id),
  faceitChampionshipId: text("faceit_championship_id"),
  faceitGameKey: text("faceit_game_key"),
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
