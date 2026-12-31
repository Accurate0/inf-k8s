CREATE TABLE "tasks_applications" (
	"name" text PRIMARY KEY NOT NULL,
	"seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "tasks_applications_name" CHECK ("tasks_applications"."name" ~ '^[a-z0-9][a-z0-9-]{0,62}$')
);
--> statement-breakpoint
INSERT INTO "tasks_applications" ("name") SELECT DISTINCT unnest("applications") FROM "tasks_tasks" ON CONFLICT DO NOTHING;
