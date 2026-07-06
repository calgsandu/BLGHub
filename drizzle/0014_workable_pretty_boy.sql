CREATE TYPE "public"."score_mode" AS ENUM('score', 'winner_only');--> statement-breakpoint
ALTER TABLE "tournaments" ADD COLUMN "score_mode" "score_mode" DEFAULT 'score' NOT NULL;