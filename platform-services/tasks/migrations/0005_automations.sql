CREATE TYPE "public"."tasks_automation_run_status" AS ENUM('applied', 'skipped', 'failed');--> statement-breakpoint
CREATE TABLE "tasks_automation_events" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "tasks_automation_events_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"trigger" text NOT NULL,
	"dedupe_key" text NOT NULL,
	"summary" text NOT NULL,
	"payload" jsonb NOT NULL,
	"received_at" timestamp with time zone DEFAULT now() NOT NULL,
	"processed_at" timestamp with time zone,
	"attempts" integer DEFAULT 0 NOT NULL,
	"error" text,
	CONSTRAINT "tasks_automation_events_dedupe_key_unique" UNIQUE("dedupe_key")
);
--> statement-breakpoint
CREATE TABLE "tasks_automation_runs" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "tasks_automation_runs_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"automation_id" uuid NOT NULL,
	"event_id" bigint NOT NULL,
	"status" "tasks_automation_run_status" NOT NULL,
	"task_ids" uuid[] DEFAULT '{}' NOT NULL,
	"actions" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"error" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tasks_automation_state" (
	"key" text PRIMARY KEY NOT NULL,
	"value" jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tasks_automations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"board_id" uuid NOT NULL,
	"name" text NOT NULL,
	"enabled" boolean DEFAULT true NOT NULL,
	"trigger" text NOT NULL,
	"key" text,
	"conditions" jsonb DEFAULT '{"mode":"all","rules":[]}'::jsonb NOT NULL,
	"actions" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_run_at" timestamp with time zone,
	CONSTRAINT "tasks_automations_board_name" UNIQUE("board_id","name"),
	CONSTRAINT "tasks_automations_name" CHECK (length("tasks_automations"."name") between 1 and 100)
);
--> statement-breakpoint
ALTER TABLE "tasks_tasks" ADD COLUMN "automation_key" text;--> statement-breakpoint
ALTER TABLE "tasks_automation_runs" ADD CONSTRAINT "tasks_automation_runs_automation_id_tasks_automations_id_fk" FOREIGN KEY ("automation_id") REFERENCES "public"."tasks_automations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tasks_automation_runs" ADD CONSTRAINT "tasks_automation_runs_event_id_tasks_automation_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."tasks_automation_events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tasks_automations" ADD CONSTRAINT "tasks_automations_board_id_tasks_boards_id_fk" FOREIGN KEY ("board_id") REFERENCES "public"."tasks_boards"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "tasks_automation_events_pending" ON "tasks_automation_events" USING btree ("id") WHERE "tasks_automation_events"."processed_at" is null;--> statement-breakpoint
CREATE INDEX "tasks_automation_events_trigger" ON "tasks_automation_events" USING btree ("trigger","id" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "tasks_automation_runs_automation" ON "tasks_automation_runs" USING btree ("automation_id","id" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "tasks_automation_runs_tasks" ON "tasks_automation_runs" USING gin ("task_ids");--> statement-breakpoint
CREATE INDEX "tasks_automations_trigger" ON "tasks_automations" USING btree ("trigger");--> statement-breakpoint
CREATE INDEX "tasks_tasks_automation_key" ON "tasks_tasks" USING btree ("board_id","automation_key") WHERE "tasks_tasks"."automation_key" is not null;