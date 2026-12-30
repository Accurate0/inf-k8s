ALTER TYPE "public"."tasks_assignee_kind" ADD VALUE 'automation';--> statement-breakpoint
ALTER TABLE "tasks_automations" ADD COLUMN "slug" text;--> statement-breakpoint
UPDATE "tasks_automations" SET "slug" = left(trim(both '-' from regexp_replace(lower("name"), '[^a-z0-9]+', '-', 'g')), 63);--> statement-breakpoint
ALTER TABLE "tasks_automations" ALTER COLUMN "slug" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "tasks_automations" ADD CONSTRAINT "tasks_automations_board_slug" UNIQUE("board_id","slug");--> statement-breakpoint
ALTER TABLE "tasks_automations" ADD CONSTRAINT "tasks_automations_slug" CHECK ("tasks_automations"."slug" ~ '^[a-z0-9][a-z0-9-]{0,62}$');
