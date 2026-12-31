DELETE FROM "tasks_releases";--> statement-breakpoint
DELETE FROM "tasks_pages" WHERE "space_id" IN (SELECT "id" FROM "tasks_spaces" WHERE "key" = 'k8s') AND 'release' = ANY("labels") AND NOT ("slug" = 'releases' AND "parent_id" IS NULL);--> statement-breakpoint
DELETE FROM "tasks_automation_state" WHERE "key" LIKE 'release:%';--> statement-breakpoint
ALTER TABLE "tasks_releases" DROP CONSTRAINT "tasks_releases_app_heads";--> statement-breakpoint
ALTER TABLE "tasks_releases" ADD COLUMN "repository" text NOT NULL;--> statement-breakpoint
ALTER TABLE "tasks_releases" ADD COLUMN "revision" text NOT NULL;--> statement-breakpoint
ALTER TABLE "tasks_releases" ADD COLUMN "previous_revision" text NOT NULL;--> statement-breakpoint
ALTER TABLE "tasks_releases" DROP COLUMN "previous_heads";--> statement-breakpoint
ALTER TABLE "tasks_releases" DROP COLUMN "heads_key";--> statement-breakpoint
ALTER TABLE "tasks_releases" ADD CONSTRAINT "tasks_releases_app_revision" UNIQUE("app","revision");