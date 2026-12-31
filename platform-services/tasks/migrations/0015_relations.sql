CREATE TYPE "public"."tasks_link_role" AS ENUM('work', 'cause');--> statement-breakpoint
CREATE TYPE "public"."tasks_relation_kind" AS ENUM('blocks', 'duplicates', 'relates', 'caused_by', 'clones');--> statement-breakpoint
CREATE TABLE "tasks_relations" (
	"task_id" uuid NOT NULL,
	"kind" "tasks_relation_kind" NOT NULL,
	"other_id" uuid NOT NULL,
	"created_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tasks_relations_task_id_kind_other_id_pk" PRIMARY KEY("task_id","kind","other_id"),
	CONSTRAINT "tasks_relations_self" CHECK ("tasks_relations"."task_id" <> "tasks_relations"."other_id"),
	CONSTRAINT "tasks_relations_ordered" CHECK ("tasks_relations"."kind" <> 'relates' or "tasks_relations"."task_id" < "tasks_relations"."other_id")
);
--> statement-breakpoint
INSERT INTO "tasks_relations" ("task_id", "kind", "other_id", "created_by", "created_at")
SELECT "task_id", 'blocks', "blocked_by_id", 'migration', "created_at" FROM "tasks_dependencies"
ON CONFLICT DO NOTHING;--> statement-breakpoint
DROP TABLE "tasks_dependencies" CASCADE;--> statement-breakpoint
ALTER TYPE "public"."tasks_event_kind" RENAME VALUE 'dependency' TO 'relation';--> statement-breakpoint
UPDATE "tasks_events"
SET "detail" = jsonb_build_object('action', "detail"->>'action', 'kind', 'blocks', 'other', "detail"->>'blockedBy', 'direction', 'outward')
WHERE "kind" = 'relation' AND "detail" ? 'blockedBy';--> statement-breakpoint
ALTER TABLE "tasks_links" ADD COLUMN "role" "tasks_link_role" DEFAULT 'work' NOT NULL;--> statement-breakpoint
ALTER TABLE "tasks_relations" ADD CONSTRAINT "tasks_relations_task_id_tasks_tasks_id_fk" FOREIGN KEY ("task_id") REFERENCES "public"."tasks_tasks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tasks_relations" ADD CONSTRAINT "tasks_relations_other_id_tasks_tasks_id_fk" FOREIGN KEY ("other_id") REFERENCES "public"."tasks_tasks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "tasks_relations_other" ON "tasks_relations" USING btree ("other_id");