CREATE TYPE "public"."tasks_page_status" AS ENUM('active', 'outdated', 'obsolete');--> statement-breakpoint
CREATE TABLE "tasks_page_links" (
	"task_id" uuid NOT NULL,
	"page_id" uuid NOT NULL,
	"created_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tasks_page_links_task_id_page_id_pk" PRIMARY KEY("task_id","page_id")
);
--> statement-breakpoint
CREATE TABLE "tasks_page_versions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"page_id" uuid NOT NULL,
	"version" integer NOT NULL,
	"title" text NOT NULL,
	"object_key" text,
	"size" integer NOT NULL,
	"sha256" text NOT NULL,
	"author" text NOT NULL,
	"message" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tasks_page_versions_page_version" UNIQUE("page_id","version")
);
--> statement-breakpoint
CREATE TABLE "tasks_pages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"space_id" uuid NOT NULL,
	"parent_id" uuid,
	"position" text COLLATE "C" NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"status" "tasks_page_status" DEFAULT 'active' NOT NULL,
	"labels" text[] DEFAULT '{}' NOT NULL,
	"applications" text[] DEFAULT '{}' NOT NULL,
	"body" text DEFAULT '' NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"legacy_ref" text,
	"created_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" text NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tasks_pages_legacy_ref_unique" UNIQUE("legacy_ref"),
	CONSTRAINT "tasks_pages_space_slug" UNIQUE("space_id","slug"),
	CONSTRAINT "tasks_pages_slug" CHECK ("tasks_pages"."slug" ~ '^[a-z0-9][a-z0-9-]{0,99}$'),
	CONSTRAINT "tasks_pages_title" CHECK (length("tasks_pages"."title") between 1 and 300),
	CONSTRAINT "tasks_pages_body" CHECK (length("tasks_pages"."body") <= 500000)
);
--> statement-breakpoint
CREATE TABLE "tasks_spaces" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"key" text NOT NULL,
	"name" text NOT NULL,
	"board_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tasks_spaces_key_unique" UNIQUE("key"),
	CONSTRAINT "tasks_spaces_key" CHECK ("tasks_spaces"."key" ~ '^[a-z][a-z0-9]{0,15}$')
);
--> statement-breakpoint
ALTER TABLE "tasks_page_links" ADD CONSTRAINT "tasks_page_links_task_id_tasks_tasks_id_fk" FOREIGN KEY ("task_id") REFERENCES "public"."tasks_tasks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tasks_page_links" ADD CONSTRAINT "tasks_page_links_page_id_tasks_pages_id_fk" FOREIGN KEY ("page_id") REFERENCES "public"."tasks_pages"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tasks_page_versions" ADD CONSTRAINT "tasks_page_versions_page_id_tasks_pages_id_fk" FOREIGN KEY ("page_id") REFERENCES "public"."tasks_pages"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tasks_pages" ADD CONSTRAINT "tasks_pages_space_id_tasks_spaces_id_fk" FOREIGN KEY ("space_id") REFERENCES "public"."tasks_spaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tasks_pages" ADD CONSTRAINT "tasks_pages_parent_id_tasks_pages_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."tasks_pages"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tasks_spaces" ADD CONSTRAINT "tasks_spaces_board_id_tasks_boards_id_fk" FOREIGN KEY ("board_id") REFERENCES "public"."tasks_boards"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "tasks_page_links_page" ON "tasks_page_links" USING btree ("page_id");--> statement-breakpoint
CREATE INDEX "tasks_pages_tree" ON "tasks_pages" USING btree ("space_id","parent_id","position");--> statement-breakpoint
CREATE INDEX "tasks_pages_labels" ON "tasks_pages" USING gin ("labels");--> statement-breakpoint
CREATE INDEX "tasks_pages_applications" ON "tasks_pages" USING gin ("applications");--> statement-breakpoint
CREATE INDEX "tasks_pages_title_trgm" ON "tasks_pages" USING gin ("title" gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "tasks_pages_search" ON "tasks_pages" USING gin ((setweight(to_tsvector('english', "title"), 'A') || setweight(to_tsvector('english', "body"), 'B')));
--> statement-breakpoint
INSERT INTO "tasks_spaces" ("key", "name", "board_id")
SELECT b."key", b."name", b."id" FROM "tasks_boards" b
WHERE b."key" = 'k8s' AND EXISTS (SELECT 1 FROM "tasks_tasks" t WHERE t."board_id" = b."id" AND t."type" = 'reference');
--> statement-breakpoint
CREATE TEMP TABLE "migrated_categories" ("label" text PRIMARY KEY, "slug" text NOT NULL, "title" text NOT NULL, "ord" int NOT NULL);
--> statement-breakpoint
INSERT INTO "migrated_categories" VALUES
  ('platform-service', 'platform-services', 'Platform services', 0),
  ('project', 'projects', 'Projects', 1),
  ('selfhosted', 'self-hosted', 'Self-hosted', 2),
  ('system', 'system-components', 'System components', 3),
  ('tooling', 'tooling', 'Tooling & libraries', 4),
  ('chart', 'charts', 'Charts', 5),
  ('infra', 'infrastructure', 'Infrastructure', 6);
--> statement-breakpoint
INSERT INTO "tasks_pages" ("space_id", "position", "slug", "title", "created_by", "updated_by")
SELECT s."id", 'a' || substr('0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'::text, (c."ord" + 1)::int, 1), c."slug", c."title", o."created_by", o."created_by"
FROM "tasks_spaces" s
CROSS JOIN "migrated_categories" c
CROSS JOIN LATERAL (SELECT t."created_by" FROM "tasks_tasks" t WHERE t."type" = 'reference' ORDER BY t."created_at" LIMIT 1) o
WHERE s."key" = 'k8s';
--> statement-breakpoint
CREATE TEMP TABLE "migrated_refs" AS
WITH refs AS (
  SELECT t.*, b."key" || '-' || t."number" AS "ref",
    trim(both '-' from regexp_replace(lower(regexp_replace(regexp_replace(regexp_replace(split_part(t."title", ':', 1), '\s*\(.*\)', ''), '^chart\s+', ''), '^crates/', '')), '[^a-z0-9]+', '-', 'g')) AS "base",
    (SELECT c."slug" FROM "migrated_categories" c WHERE c."label" = ANY (t."labels") LIMIT 1) AS "category"
  FROM "tasks_tasks" t JOIN "tasks_boards" b ON b."id" = t."board_id"
  WHERE t."type" = 'reference' AND b."key" = 'k8s'
)
SELECT refs.*,
  CASE WHEN row_number() OVER (PARTITION BY "base" ORDER BY "number") = 1 THEN "base" ELSE "base" || '-' || row_number() OVER (PARTITION BY "base" ORDER BY "number") END AS "slug",
  row_number() OVER (PARTITION BY "category" ORDER BY lower("title")) - 1 AS "ord"
FROM refs;
--> statement-breakpoint
INSERT INTO "tasks_pages" ("space_id", "parent_id", "position", "slug", "title", "status", "labels", "applications", "body", "legacy_ref", "created_by", "created_at", "updated_by", "updated_at")
SELECT s."id", p."id", 'a' || substr('0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'::text, (r."ord" + 1)::int, 1), r."slug", r."title", r."status"::text::"tasks_page_status",
  ARRAY(SELECT l FROM unnest(r."labels") l WHERE l <> 'docs' AND l NOT IN (SELECT "label" FROM "migrated_categories")),
  r."applications", r."body", r."ref", r."created_by", r."created_at", r."created_by", r."updated_at"
FROM "migrated_refs" r
JOIN "tasks_spaces" s ON s."key" = 'k8s'
LEFT JOIN "tasks_pages" p ON p."space_id" = s."id" AND p."slug" = r."category" AND p."parent_id" IS NULL;
--> statement-breakpoint
DO $$
DECLARE r record;
BEGIN
  FOR r IN SELECT "ref", "slug" FROM "migrated_refs" LOOP
    UPDATE "tasks_pages" SET "body" = regexp_replace(
      regexp_replace("body", '^- ' || r."ref" || ': (.*)$', '- [\1](/pages/k8s/' || r."slug" || ')', 'gn'),
      '\m' || r."ref" || '\M', '[' || r."ref" || '](/pages/k8s/' || r."slug" || ')', 'g')
    WHERE "legacy_ref" IS NOT NULL AND "body" ~ ('\m' || r."ref" || '\M');
  END LOOP;
END $$;
--> statement-breakpoint
UPDATE "tasks_pages" SET "body" = replace("body", '## Related references', '## Related pages') WHERE "legacy_ref" IS NOT NULL;
--> statement-breakpoint
UPDATE "tasks_pages" c SET "body" = (
  SELECT string_agg('- [' || p."title" || '](/pages/k8s/' || p."slug" || ')', E'\n' ORDER BY p."position")
  FROM "tasks_pages" p WHERE p."parent_id" = c."id"
)
WHERE c."parent_id" IS NULL AND c."legacy_ref" IS NULL AND EXISTS (SELECT 1 FROM "tasks_pages" p WHERE p."parent_id" = c."id");
--> statement-breakpoint
INSERT INTO "tasks_page_versions" ("page_id", "version", "title", "size", "sha256", "author", "message", "created_at")
SELECT p."id", 1, p."title", octet_length(p."body"), encode(sha256(convert_to(p."body", 'UTF8')), 'hex'), p."created_by",
  CASE WHEN p."legacy_ref" IS NULL THEN 'created by the reference migration' ELSE 'migrated from ' || p."legacy_ref" END, p."created_at"
FROM "tasks_pages" p;
--> statement-breakpoint
DELETE FROM "tasks_tasks" WHERE "type" = 'reference';
--> statement-breakpoint
DROP TABLE "migrated_refs";
--> statement-breakpoint
DROP TABLE "migrated_categories";
--> statement-breakpoint
ALTER TABLE "tasks_tasks" DROP CONSTRAINT "tasks_tasks_type_status";--> statement-breakpoint
ALTER TABLE "tasks_tasks" ALTER COLUMN "status" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "tasks_tasks" ALTER COLUMN "status" SET DEFAULT 'todo'::text;--> statement-breakpoint
DROP TYPE "public"."tasks_status";--> statement-breakpoint
CREATE TYPE "public"."tasks_status" AS ENUM('backlog', 'todo', 'in_progress', 'review', 'done', 'cancelled');--> statement-breakpoint
ALTER TABLE "tasks_tasks" ALTER COLUMN "status" SET DEFAULT 'todo'::"public"."tasks_status";--> statement-breakpoint
ALTER TABLE "tasks_tasks" ALTER COLUMN "status" SET DATA TYPE "public"."tasks_status" USING "status"::"public"."tasks_status";--> statement-breakpoint
ALTER TABLE "tasks_tasks" ALTER COLUMN "type" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "tasks_tasks" ALTER COLUMN "type" SET DEFAULT 'task'::text;--> statement-breakpoint
DROP TYPE "public"."tasks_type";--> statement-breakpoint
CREATE TYPE "public"."tasks_type" AS ENUM('task', 'bug', 'story', 'epic', 'upgrade');--> statement-breakpoint
ALTER TABLE "tasks_tasks" ALTER COLUMN "type" SET DEFAULT 'task'::"public"."tasks_type";--> statement-breakpoint
ALTER TABLE "tasks_tasks" ALTER COLUMN "type" SET DATA TYPE "public"."tasks_type" USING "type"::"public"."tasks_type";