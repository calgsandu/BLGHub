CREATE TYPE "public"."partner_tier" AS ENUM('principal', 'media', 'partener');--> statement-breakpoint
CREATE TABLE "partners" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"logo_url" text,
	"url" text,
	"tier" "partner_tier" DEFAULT 'partener' NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "player_ranking_points" (
	"id" serial PRIMARY KEY NOT NULL,
	"player_id" integer NOT NULL,
	"tournament_id" integer NOT NULL,
	"game_id" integer NOT NULL,
	"points" integer NOT NULL,
	"placement" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "players" ADD COLUMN "faceit_nickname" text;--> statement-breakpoint
ALTER TABLE "players" ADD COLUMN "faceit_elo" integer;--> statement-breakpoint
ALTER TABLE "players" ADD COLUMN "faceit_skill_level" integer;--> statement-breakpoint
ALTER TABLE "player_ranking_points" ADD CONSTRAINT "player_ranking_points_player_id_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "player_ranking_points" ADD CONSTRAINT "player_ranking_points_tournament_id_tournaments_id_fk" FOREIGN KEY ("tournament_id") REFERENCES "public"."tournaments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "player_ranking_points" ADD CONSTRAINT "player_ranking_points_game_id_games_id_fk" FOREIGN KEY ("game_id") REFERENCES "public"."games"("id") ON DELETE no action ON UPDATE no action;