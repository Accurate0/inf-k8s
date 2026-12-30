DELETE FROM "tasks_assignees" a
  WHERE a."kind" = 'agent' AND a."name" = 'claude-k8s'
  AND EXISTS (SELECT 1 FROM "tasks_assignees" b WHERE b."task_id" = a."task_id" AND b."kind" = 'agent' AND b."name" = 'claude-code');--> statement-breakpoint
UPDATE "tasks_assignees" SET "name" = 'claude-code' WHERE "kind" = 'agent' AND "name" = 'claude-k8s';--> statement-breakpoint
UPDATE "tasks_assignees" SET "assigned_by" = split_part("assigned_by", '/', 1) || '/claude-code' WHERE split_part("assigned_by", '/', 2) = 'claude-k8s';--> statement-breakpoint
UPDATE "tasks_comments" SET "agent" = 'claude-code' WHERE "agent" = 'claude-k8s';--> statement-breakpoint
UPDATE "tasks_tasks" SET "created_by" = split_part("created_by", '/', 1) || '/claude-code' WHERE split_part("created_by", '/', 2) = 'claude-k8s';--> statement-breakpoint
UPDATE "tasks_events" SET "actor" = split_part("actor", '/', 1) || '/claude-code' WHERE split_part("actor", '/', 2) = 'claude-k8s';--> statement-breakpoint
UPDATE "tasks_events" SET "detail" = jsonb_set("detail", '{name}', '"claude-code"')
  WHERE "kind" IN ('assigned', 'unassigned') AND "detail"->>'kind' = 'agent' AND "detail"->>'name' = 'claude-k8s';--> statement-breakpoint
CREATE TABLE "tasks_users" (
	"kind" "tasks_assignee_kind" NOT NULL,
	"name" text NOT NULL,
	"display_name" text,
	"disabled" boolean DEFAULT false NOT NULL,
	"created_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_seen_at" timestamp with time zone,
	CONSTRAINT "tasks_users_kind_name_pk" PRIMARY KEY("kind","name"),
	CONSTRAINT "tasks_users_name_length" CHECK (length("tasks_users"."name") between 1 and 100)
);
--> statement-breakpoint
INSERT INTO "tasks_users" ("kind", "name", "created_by")
  SELECT DISTINCT "kind"::"tasks_assignee_kind", "name", 'migration' FROM (
    SELECT "kind", "name" FROM "tasks_assignees"
    UNION SELECT 'user', "author" FROM "tasks_comments"
    UNION SELECT 'agent', "agent" FROM "tasks_comments" WHERE "agent" IS NOT NULL
    UNION SELECT 'user', split_part("created_by", '/', 1) FROM "tasks_tasks"
    UNION SELECT 'agent', split_part("created_by", '/', 2) FROM "tasks_tasks" WHERE split_part("created_by", '/', 2) <> ''
    UNION SELECT 'user', split_part("actor", '/', 1) FROM "tasks_events"
    UNION SELECT 'agent', split_part("actor", '/', 2) FROM "tasks_events" WHERE split_part("actor", '/', 2) <> ''
    UNION SELECT 'agent', 'claude-code'
  ) AS known ("kind", "name")
  WHERE length("name") BETWEEN 1 AND 100
  ON CONFLICT DO NOTHING;--> statement-breakpoint
ALTER TABLE "tasks_assignees" ADD CONSTRAINT "tasks_assignees_user" FOREIGN KEY ("kind","name") REFERENCES "public"."tasks_users"("kind","name") ON DELETE no action ON UPDATE cascade;
