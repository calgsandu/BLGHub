DROP INDEX "slots_registration_idx";--> statement-breakpoint
DROP INDEX "registrations_tournament_user_idx";--> statement-breakpoint
ALTER TABLE "registration_slots" ADD CONSTRAINT "slots_unique_player" UNIQUE("registration_id","player_id");--> statement-breakpoint
ALTER TABLE "registrations" ADD CONSTRAINT "registrations_unique_user" UNIQUE("tournament_id","user_id");--> statement-breakpoint
ALTER TABLE "registrations" ADD CONSTRAINT "registrations_unique_team" UNIQUE("tournament_id","team_id");