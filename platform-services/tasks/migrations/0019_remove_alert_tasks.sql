DELETE FROM "tasks_automations" WHERE "slug" IN ('bug-from-a-firing-alert', 'note-a-resolved-alert');--> statement-breakpoint
DELETE FROM "tasks_tasks" WHERE "created_by" = 'automation/bug-from-a-firing-alert';
