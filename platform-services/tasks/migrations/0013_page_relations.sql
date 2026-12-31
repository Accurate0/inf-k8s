CREATE TABLE "tasks_page_relations" (
	"page_id" uuid NOT NULL,
	"related_id" uuid NOT NULL,
	"created_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tasks_page_relations_page_id_related_id_pk" PRIMARY KEY("page_id","related_id"),
	CONSTRAINT "tasks_page_relations_ordered" CHECK ("tasks_page_relations"."page_id" < "tasks_page_relations"."related_id")
);
--> statement-breakpoint
ALTER TABLE "tasks_page_relations" ADD CONSTRAINT "tasks_page_relations_page_id_tasks_pages_id_fk" FOREIGN KEY ("page_id") REFERENCES "public"."tasks_pages"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tasks_page_relations" ADD CONSTRAINT "tasks_page_relations_related_id_tasks_pages_id_fk" FOREIGN KEY ("related_id") REFERENCES "public"."tasks_pages"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "tasks_page_relations_related" ON "tasks_page_relations" USING btree ("related_id");--> statement-breakpoint
INSERT INTO "tasks_page_relations" ("page_id", "related_id", "created_by")
SELECT DISTINCT least(p."id", r."id"), greatest(p."id", r."id"), p."updated_by"
FROM "tasks_pages" p
CROSS JOIN LATERAL regexp_matches(p."body", '\]\(/pages/([a-z0-9]+)/([a-z0-9-]+)\)', 'g') AS m
JOIN "tasks_spaces" sp ON sp."key" = m[1]
JOIN "tasks_pages" r ON r."space_id" = sp."id" AND r."slug" = m[2]
WHERE r."id" <> p."id"
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "tasks_page_links" ("task_id", "page_id", "created_by")
SELECT DISTINCT t."id", p."id", p."updated_by"
FROM "tasks_pages" p
CROSS JOIN LATERAL regexp_matches(p."body", '(?:^|[^a-z0-9/-])([a-z][a-z0-9]*)-([0-9]+)(?![a-z0-9-])', 'gi') AS m
JOIN "tasks_boards" b ON b."key" = lower(m[1])
JOIN "tasks_tasks" t ON t."board_id" = b."id" AND t."number" = m[2]::int
ON CONFLICT DO NOTHING;--> statement-breakpoint
CREATE TEMP TABLE "rewritten_pages" AS
SELECT p."id", p."body" AS "before", rtrim(regexp_replace(p."body", E'\\n*## Related pages\\n(?:- [^\\n]*(?:\\n|$))*', E'\n'), E'\n') AS "body"
FROM "tasks_pages" p;--> statement-breakpoint
DO $$
DECLARE
  target record;
BEGIN
  FOR target IN
    SELECT p."legacy_ref", split_part(p."title", ': ', 1) AS "title", s."key" || '/' || p."slug" AS "path"
    FROM "tasks_pages" p JOIN "tasks_spaces" s ON s."id" = p."space_id"
    WHERE p."legacy_ref" IS NOT NULL
  LOOP
    UPDATE "rewritten_pages"
    SET "body" = regexp_replace(
      replace("body", '[' || target."legacy_ref" || '](/pages/' || target."path" || ')', '[' || target."title" || '](/pages/' || target."path" || ')'),
      '(^|[^\[a-z0-9/`-])' || target."legacy_ref" || '(?![a-z0-9-])',
      '\1[' || replace(target."title", '\', '') || '](/pages/' || target."path" || ')',
      'gi'
    )
    WHERE "body" ~* ('(^|[^a-z0-9/-])' || target."legacy_ref" || '(?![a-z0-9-])');
  END LOOP;
END $$;--> statement-breakpoint
UPDATE "tasks_pages" p
SET "body" = w."body", "version" = p."version" + 1, "updated_at" = now()
FROM "rewritten_pages" w
WHERE p."id" = w."id" AND w."body" <> w."before";--> statement-breakpoint
INSERT INTO "tasks_page_versions" ("page_id", "version", "title", "object_key", "size", "sha256", "author", "message")
SELECT p."id", p."version", p."title", NULL, octet_length(p."body"), encode(sha256(convert_to(p."body", 'UTF8')), 'hex'), p."updated_by", 'related pages and mentions moved to page relations'
FROM "tasks_pages" p
JOIN "rewritten_pages" w ON w."id" = p."id"
WHERE w."body" <> w."before";--> statement-breakpoint
DROP TABLE "rewritten_pages";
