CREATE TYPE "public"."registration_state" AS ENUM('draft', 'complete', 'pending', 'approved', 'rejected', 'waitlisted', 'checked_in', 'no_show');--> statement-breakpoint
CREATE TABLE "registration_slots" (
	"id" serial PRIMARY KEY NOT NULL,
	"registration_id" integer NOT NULL,
	"role" text DEFAULT 'player' NOT NULL,
	"player_id" integer,
	"user_id" text,
	"nickname" text,
	"faceit_nickname" text,
	"faceit_elo" integer,
	"faceit_level" integer,
	"discord" text,
	"confirmed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "players" ADD COLUMN "faceit_id" text;--> statement-breakpoint
ALTER TABLE "players" ADD COLUMN "slug" text;--> statement-breakpoint
ALTER TABLE "registrations" ADD COLUMN "state" "registration_state" DEFAULT 'pending' NOT NULL;--> statement-breakpoint
ALTER TABLE "registrations" ADD COLUMN "invite_token" text;--> statement-breakpoint
ALTER TABLE "registrations" ADD COLUMN "waitlist_position" integer;--> statement-breakpoint
ALTER TABLE "registrations" ADD COLUMN "checked_in_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "tournaments" ADD COLUMN "checkin_opens_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "tournaments" ADD COLUMN "checkin_closes_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "tournaments" ADD COLUMN "roster_lock_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "tournaments" ADD COLUMN "require_faceit_linked" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "tournaments" ADD COLUMN "min_faceit_level" integer;--> statement-breakpoint
ALTER TABLE "tournaments" ADD COLUMN "roster_min" integer;--> statement-breakpoint
ALTER TABLE "tournaments" ADD COLUMN "roster_max" integer;--> statement-breakpoint
ALTER TABLE "tournaments" ADD COLUMN "subs_max" integer;--> statement-breakpoint
ALTER TABLE "registration_slots" ADD CONSTRAINT "registration_slots_registration_id_registrations_id_fk" FOREIGN KEY ("registration_id") REFERENCES "public"."registrations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "registration_slots" ADD CONSTRAINT "registration_slots_player_id_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "players" ADD CONSTRAINT "players_faceit_id_unique" UNIQUE("faceit_id");--> statement-breakpoint
ALTER TABLE "players" ADD CONSTRAINT "players_slug_unique" UNIQUE("slug");--> statement-breakpoint
ALTER TABLE "registrations" ADD CONSTRAINT "registrations_invite_token_unique" UNIQUE("invite_token");