DELETE FROM "tasks_page_relations" r
USING "tasks_pages" a, "tasks_pages" b
WHERE a."id" = r."page_id" AND b."id" = r."related_id"
  AND (a."parent_id" = b."id" OR b."parent_id" = a."id");
