CREATE TABLE "tasks_release_commits" (
	"release_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"repository" text NOT NULL,
	"sha" text NOT NULL,
	"title" text NOT NULL,
	"author" text NOT NULL,
	"committed_at" timestamp with time zone,
	CONSTRAINT "tasks_release_commits_release_id_repository_sha_pk" PRIMARY KEY("release_id","repository","sha")
);
--> statement-breakpoint
CREATE TABLE "tasks_release_tasks" (
	"release_id" uuid NOT NULL,
	"task_id" uuid NOT NULL,
	CONSTRAINT "tasks_release_tasks_release_id_task_id_pk" PRIMARY KEY("release_id","task_id")
);
--> statement-breakpoint
CREATE TABLE "tasks_releases" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"app" text NOT NULL,
	"name" text NOT NULL,
	"number" integer NOT NULL,
	"heads" jsonb NOT NULL,
	"previous_heads" jsonb,
	"heads_key" text NOT NULL,
	"truncated" boolean DEFAULT false NOT NULL,
	"page_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tasks_releases_app_heads" UNIQUE("app","heads_key"),
	CONSTRAINT "tasks_releases_app_name" UNIQUE("app","name")
);
--> statement-breakpoint
ALTER TABLE "tasks_release_commits" ADD CONSTRAINT "tasks_release_commits_release_id_tasks_releases_id_fk" FOREIGN KEY ("release_id") REFERENCES "public"."tasks_releases"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tasks_release_tasks" ADD CONSTRAINT "tasks_release_tasks_release_id_tasks_releases_id_fk" FOREIGN KEY ("release_id") REFERENCES "public"."tasks_releases"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tasks_release_tasks" ADD CONSTRAINT "tasks_release_tasks_task_id_tasks_tasks_id_fk" FOREIGN KEY ("task_id") REFERENCES "public"."tasks_tasks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tasks_releases" ADD CONSTRAINT "tasks_releases_page_id_tasks_pages_id_fk" FOREIGN KEY ("page_id") REFERENCES "public"."tasks_pages"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "tasks_release_tasks_task" ON "tasks_release_tasks" USING btree ("task_id");--> statement-breakpoint
CREATE INDEX "tasks_releases_app_created" ON "tasks_releases" USING btree ("app","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "tasks_releases_created" ON "tasks_releases" USING btree ("created_at" DESC NULLS LAST);