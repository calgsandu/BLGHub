CREATE TYPE "public"."registration_status" AS ENUM('pending', 'approved', 'rejected');--> statement-breakpoint
CREATE TABLE "registrations" (
	"id" serial PRIMARY KEY NOT NULL,
	"tournament_id" integer NOT NULL,
	"mode" "tournament_mode" NOT NULL,
	"status" "registration_status" DEFAULT 'pending' NOT NULL,
	"team_name" text,
	"team_tag" text,
	"team_logo_url" text,
	"captain_name" text NOT NULL,
	"contact_email" text NOT NULL,
	"contact_phone" text,
	"contact_discord" text,
	"roster" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"rules_accepted" boolean DEFAULT false NOT NULL,
	"approved_entry_id" integer,
	"reject_reason" text,
	"reviewed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "registrations" ADD CONSTRAINT "registrations_tournament_id_tournaments_id_fk" FOREIGN KEY ("tournament_id") REFERENCES "public"."tournaments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "registrations" ADD CONSTRAINT "registrations_approved_entry_id_tournament_entries_id_fk" FOREIGN KEY ("approved_entry_id") REFERENCES "public"."tournament_entries"("id") ON DELETE set null ON UPDATE no action;