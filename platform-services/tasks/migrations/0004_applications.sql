ALTER TABLE "tasks_tasks" ADD COLUMN "applications" text[] DEFAULT '{}' NOT NULL;--> statement-breakpoint
CREATE INDEX "tasks_tasks_applications" ON "tasks_tasks" USING gin ("applications");