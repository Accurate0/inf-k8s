CREATE TYPE "public"."tasks_priority" AS ENUM('low', 'medium', 'high', 'critical');--> statement-breakpoint
ALTER TABLE "tasks_tasks" ALTER COLUMN "priority" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "tasks_tasks" ALTER COLUMN "priority" SET DATA TYPE "public"."tasks_priority" USING (
  CASE
    WHEN "priority" < 0 THEN 'low'
    WHEN "priority" <= 1 THEN 'medium'
    WHEN "priority" = 2 THEN 'high'
    ELSE 'critical'
  END
)::"public"."tasks_priority";--> statement-breakpoint
ALTER TABLE "tasks_tasks" ALTER COLUMN "priority" SET DEFAULT 'medium'::"public"."tasks_priority";
