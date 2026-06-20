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

export type Game = typeof games.$inferSelect;
export type NewGame = typeof games.$inferInsert;
export type Player = typeof players.$inferSelect;
export type Team = typeof teams.$inferSelect;
export type TournamentFormat = typeof tournamentFormats.$inferSelect;
export type Tournament = typeof tournaments.$inferSelect;
export type TournamentEntry = typeof tournamentEntries.$inferSelect;
