CREATE TYPE "public"."tasks_type" AS ENUM('task', 'bug', 'story', 'epic');--> statement-breakpoint
ALTER TABLE "tasks_boards" ADD COLUMN "repo" text;--> statement-breakpoint
CREATE TABLE "tasks_comments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"task_id" uuid NOT NULL,
	"author" text NOT NULL,
	"agent" text,
	"body" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tasks_comments_body" CHECK (length("tasks_comments"."body") between 1 and 20000)
);
--> statement-breakpoint
ALTER TABLE "tasks_comments" ADD CONSTRAINT "tasks_comments_task_id_tasks_tasks_id_fk" FOREIGN KEY ("task_id") REFERENCES "public"."tasks_tasks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "tasks_comments_task" ON "tasks_comments" USING btree ("task_id","created_at");--> statement-breakpoint
INSERT INTO "tasks_comments" ("task_id", "author", "agent", "body", "created_at", "updated_at")
  SELECT "task_id", split_part("actor", '/', 1), nullif(split_part("actor", '/', 2), ''), coalesce("body", ''), "created_at", "created_at"
  FROM "tasks_events" WHERE "kind" = 'note' AND coalesce("body", '') <> '';--> statement-breakpoint
DELETE FROM "tasks_events" WHERE "kind" = 'note';--> statement-breakpoint
ALTER TYPE "public"."tasks_event_kind" RENAME VALUE 'note' TO 'parent';--> statement-breakpoint
ALTER TABLE "tasks_tasks" ADD COLUMN "type" "tasks_type" DEFAULT 'task' NOT NULL;--> statement-breakpoint
ALTER TABLE "tasks_tasks" ADD COLUMN "parent_id" uuid;--> statement-breakpoint
ALTER TABLE "tasks_tasks" ADD COLUMN "due_date" date;--> statement-breakpoint
ALTER TABLE "tasks_tasks" ADD COLUMN "estimate" integer;--> statement-breakpoint
ALTER TABLE "tasks_tasks" ADD COLUMN "rank" text COLLATE "C";--> statement-breakpoint
WITH ordered AS (
  SELECT "id", row_number() OVER (PARTITION BY "board_id" ORDER BY "priority" DESC, "created_at", "id") - 1 AS n
  FROM "tasks_tasks"
), digits AS (
  SELECT '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'::text AS d
)
UPDATE "tasks_tasks" t SET "rank" = CASE
    WHEN o.n < 62 THEN 'a' || substr(digits.d, o.n::int + 1, 1)
    ELSE 'b' || substr(digits.d, (o.n / 62)::int + 1, 1) || substr(digits.d, (o.n % 62)::int + 1, 1)
  END
FROM ordered o, digits WHERE o."id" = t."id";--> statement-breakpoint
ALTER TABLE "tasks_tasks" ALTER COLUMN "rank" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "tasks_tasks" ADD CONSTRAINT "tasks_tasks_parent_id_tasks_tasks_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."tasks_tasks"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "tasks_tasks_board_rank" ON "tasks_tasks" USING btree ("board_id","rank");--> statement-breakpoint
CREATE INDEX "tasks_tasks_parent" ON "tasks_tasks" USING btree ("parent_id");--> statement-breakpoint
ALTER TABLE "tasks_tasks" ADD CONSTRAINT "tasks_tasks_estimate" CHECK ("tasks_tasks"."estimate" >= 0);
