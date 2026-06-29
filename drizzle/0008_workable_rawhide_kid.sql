ALTER TABLE "tournaments" ADD COLUMN "location" text;--> statement-breakpoint
ALTER TABLE "tournaments" ADD COLUMN "image_url" text;--> statement-breakpoint
ALTER TABLE "tournaments" ADD COLUMN "entry_fee" text;--> statement-breakpoint
ALTER TABLE "tournaments" ADD COLUMN "participants" integer;--> statement-breakpoint
ALTER TABLE "tournaments" ADD COLUMN "podium" jsonb DEFAULT '[]'::jsonb NOT NULL;