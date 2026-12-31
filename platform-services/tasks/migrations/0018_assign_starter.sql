INSERT INTO "tasks_automation_state" ("key", "value")
SELECT 'defaults:' || b."id" || ':assign-whoever-starts-a-task', 'true'::jsonb
FROM "tasks_boards" b
WHERE EXISTS (
  SELECT 1 FROM "tasks_automation_state" s
  WHERE s."key" = 'defaults:' || b."id" || ':assignee-before-in-progress'
)
ON CONFLICT DO NOTHING;--> statement-breakpoint
UPDATE "tasks_automations"
SET "name" = 'Assign whoever starts a task',
    "slug" = 'assign-whoever-starts-a-task',
    "actions" = '[{"type": "assign_mover"}]'::jsonb,
    "updated_at" = now()
WHERE "slug" = 'assignee-before-in-progress'
  AND "trigger" = 'task.transition'
  AND "actions" = '[{"type": "require", "message": "Assign someone before starting"}]'::jsonb;
