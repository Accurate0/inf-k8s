ALTER TYPE "public"."tasks_type" ADD VALUE 'reference';--> statement-breakpoint
CREATE INDEX "tasks_comments_search" ON "tasks_comments" USING gin (to_tsvector('english', "body"));--> statement-breakpoint
CREATE INDEX "tasks_tasks_search" ON "tasks_tasks" USING gin ((setweight(to_tsvector('english', "title"), 'A') || setweight(to_tsvector('english', "body"), 'B')));--> statement-breakpoint
ALTER TABLE "tasks_tasks" ADD CONSTRAINT "tasks_tasks_reference_status" CHECK ("tasks_tasks"."type"::text <> 'reference' or "tasks_tasks"."status"::text in ('todo', 'cancelled'));