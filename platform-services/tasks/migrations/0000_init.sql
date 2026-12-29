CREATE TYPE "public"."tasks_assignee_kind" AS ENUM('user', 'agent');--> statement-breakpoint
CREATE TYPE "public"."tasks_event_kind" AS ENUM('created', 'edited', 'status', 'assigned', 'unassigned', 'note', 'link', 'dependency');--> statement-breakpoint
CREATE TYPE "public"."tasks_link_kind" AS ENUM('repo', 'branch', 'commit', 'pr', 'run', 'url');--> statement-breakpoint
CREATE TYPE "public"."tasks_status" AS ENUM('backlog', 'todo', 'in_progress', 'review', 'done', 'cancelled');--> statement-breakpoint
CREATE TABLE "tasks_assignees" (
	"task_id" uuid NOT NULL,
	"kind" "tasks_assignee_kind" NOT NULL,
	"name" text NOT NULL,
	"assigned_by" text NOT NULL,
	"assigned_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tasks_assignees_task_id_kind_name_pk" PRIMARY KEY("task_id","kind","name"),
	CONSTRAINT "tasks_assignees_name_length" CHECK (length("tasks_assignees"."name") between 1 and 100)
);
--> statement-breakpoint
CREATE TABLE "tasks_boards" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"key" text NOT NULL,
	"name" text NOT NULL,
	"next_number" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tasks_boards_key_unique" UNIQUE("key"),
	CONSTRAINT "tasks_boards_key" CHECK ("tasks_boards"."key" ~ '^[a-z][a-z0-9]{0,15}$')
);
--> statement-breakpoint
CREATE TABLE "tasks_dependencies" (
	"task_id" uuid NOT NULL,
	"blocked_by_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tasks_dependencies_task_id_blocked_by_id_pk" PRIMARY KEY("task_id","blocked_by_id"),
	CONSTRAINT "tasks_dependencies_self" CHECK ("tasks_dependencies"."task_id" <> "tasks_dependencies"."blocked_by_id")
);
--> statement-breakpoint
CREATE TABLE "tasks_events" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "tasks_events_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"task_id" uuid NOT NULL,
	"kind" "tasks_event_kind" NOT NULL,
	"actor" text NOT NULL,
	"body" text,
	"detail" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tasks_links" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"task_id" uuid NOT NULL,
	"kind" "tasks_link_kind" NOT NULL,
	"ref" text NOT NULL,
	"url" text,
	"title" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tasks_links_task_ref" UNIQUE("task_id","kind","ref")
);
--> statement-breakpoint
CREATE TABLE "tasks_tasks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"board_id" uuid NOT NULL,
	"number" integer NOT NULL,
	"title" text NOT NULL,
	"body" text DEFAULT '' NOT NULL,
	"status" "tasks_status" DEFAULT 'todo' NOT NULL,
	"priority" integer DEFAULT 0 NOT NULL,
	"labels" text[] DEFAULT '{}' NOT NULL,
	"created_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tasks_tasks_board_number" UNIQUE("board_id","number"),
	CONSTRAINT "tasks_tasks_title" CHECK (length("tasks_tasks"."title") between 1 and 300)
);
--> statement-breakpoint
ALTER TABLE "tasks_assignees" ADD CONSTRAINT "tasks_assignees_task_id_tasks_tasks_id_fk" FOREIGN KEY ("task_id") REFERENCES "public"."tasks_tasks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tasks_dependencies" ADD CONSTRAINT "tasks_dependencies_task_id_tasks_tasks_id_fk" FOREIGN KEY ("task_id") REFERENCES "public"."tasks_tasks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tasks_dependencies" ADD CONSTRAINT "tasks_dependencies_blocked_by_id_tasks_tasks_id_fk" FOREIGN KEY ("blocked_by_id") REFERENCES "public"."tasks_tasks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tasks_events" ADD CONSTRAINT "tasks_events_task_id_tasks_tasks_id_fk" FOREIGN KEY ("task_id") REFERENCES "public"."tasks_tasks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tasks_links" ADD CONSTRAINT "tasks_links_task_id_tasks_tasks_id_fk" FOREIGN KEY ("task_id") REFERENCES "public"."tasks_tasks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tasks_tasks" ADD CONSTRAINT "tasks_tasks_board_id_tasks_boards_id_fk" FOREIGN KEY ("board_id") REFERENCES "public"."tasks_boards"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "tasks_assignees_name" ON "tasks_assignees" USING btree ("kind","name");--> statement-breakpoint
CREATE INDEX "tasks_dependencies_blocked_by" ON "tasks_dependencies" USING btree ("blocked_by_id");--> statement-breakpoint
CREATE INDEX "tasks_events_task" ON "tasks_events" USING btree ("task_id","id" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "tasks_tasks_board_status" ON "tasks_tasks" USING btree ("board_id","status","priority" DESC NULLS LAST,"number");--> statement-breakpoint
CREATE INDEX "tasks_tasks_labels" ON "tasks_tasks" USING gin ("labels");