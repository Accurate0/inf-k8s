CREATE EXTENSION IF NOT EXISTS pg_trgm;--> statement-breakpoint
CREATE INDEX "tasks_tasks_title_trgm" ON "tasks_tasks" USING gin ("title" gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "tasks_tasks_body_trgm" ON "tasks_tasks" USING gin ("body" gin_trgm_ops);
