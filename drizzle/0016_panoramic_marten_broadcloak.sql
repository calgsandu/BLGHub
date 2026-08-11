CREATE TABLE "posts" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"tag" text DEFAULT 'RECAP' NOT NULL,
	"game_slug" text,
	"excerpt" text NOT NULL,
	"body" text NOT NULL,
	"image_url" text,
	"read_minutes" integer,
	"published_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "posts_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "roster_members" (
	"id" serial PRIMARY KEY NOT NULL,
	"handle" text NOT NULL,
	"name" text NOT NULL,
	"role" text NOT NULL,
	"game" text DEFAULT 'CS2' NOT NULL,
	"initials" text NOT NULL,
	"accent" text DEFAULT '#6B5797' NOT NULL,
	"status" text,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "roster_members_handle_unique" UNIQUE("handle")
);
