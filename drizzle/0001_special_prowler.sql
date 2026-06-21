CREATE TYPE "public"."match_bracket" AS ENUM('winners', 'losers', 'group', 'final');--> statement-breakpoint
CREATE TYPE "public"."match_status" AS ENUM('pending', 'live', 'done');--> statement-breakpoint
CREATE TABLE "match_participants" (
	"id" serial PRIMARY KEY NOT NULL,
	"match_id" integer NOT NULL,
	"entry_id" integer,
	"slot" integer NOT NULL,
	"score" integer,
	"placement" integer,
	"points" integer,
	"is_winner" boolean DEFAULT false NOT NULL,
	CONSTRAINT "mp_unique_slot" UNIQUE("match_id","slot")
);
--> statement-breakpoint
CREATE TABLE "matches" (
	"id" serial PRIMARY KEY NOT NULL,
	"tournament_id" integer NOT NULL,
	"round" integer NOT NULL,
	"round_label" text,
	"bracket" "match_bracket" DEFAULT 'winners' NOT NULL,
	"position" integer NOT NULL,
	"best_of" integer DEFAULT 1 NOT NULL,
	"status" "match_status" DEFAULT 'pending' NOT NULL,
	"winner_entry_id" integer,
	"next_match_id" integer,
	"next_slot" integer,
	"loser_next_match_id" integer,
	"loser_next_slot" integer,
	"stream_url" text,
	"starts_at" timestamp with time zone,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "match_participants" ADD CONSTRAINT "match_participants_match_id_matches_id_fk" FOREIGN KEY ("match_id") REFERENCES "public"."matches"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "match_participants" ADD CONSTRAINT "match_participants_entry_id_tournament_entries_id_fk" FOREIGN KEY ("entry_id") REFERENCES "public"."tournament_entries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "matches" ADD CONSTRAINT "matches_tournament_id_tournaments_id_fk" FOREIGN KEY ("tournament_id") REFERENCES "public"."tournaments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "matches" ADD CONSTRAINT "matches_winner_entry_id_tournament_entries_id_fk" FOREIGN KEY ("winner_entry_id") REFERENCES "public"."tournament_entries"("id") ON DELETE set null ON UPDATE no action;