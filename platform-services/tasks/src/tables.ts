import { sql } from 'drizzle-orm';
import {
  type AnyPgColumn,
  bigint,
  boolean,
  check,
  foreignKey,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';

export const STATUSES = ['backlog', 'todo', 'in_progress', 'review', 'done', 'cancelled'] as const;
export const PAGE_STATUSES = ['active', 'outdated', 'obsolete'] as const;
export const PRIORITIES = ['low', 'medium', 'high', 'critical'] as const;
export const TYPES = ['task', 'bug', 'story', 'epic', 'upgrade'] as const;
export const ASSIGNEE_KINDS = ['user', 'agent', 'automation'] as const;
export const LINK_KINDS = ['repo', 'branch', 'commit', 'pr', 'run', 'url'] as const;
export const EVENT_KINDS = [
  'created',
  'edited',
  'status',
  'assigned',
  'unassigned',
  'parent',
  'link',
  'relation',
] as const;
export const RELATION_KINDS = ['blocks', 'duplicates', 'relates', 'caused_by', 'clones'] as const;
export const LINK_ROLES = ['work', 'cause'] as const;

export type Status = (typeof STATUSES)[number];
export type PageStatus = (typeof PAGE_STATUSES)[number];
export type Priority = (typeof PRIORITIES)[number];
export type TaskType = (typeof TYPES)[number];
export type AssigneeKind = (typeof ASSIGNEE_KINDS)[number];
export type LinkKind = (typeof LINK_KINDS)[number];
export type EventKind = (typeof EVENT_KINDS)[number];
export type RelationKind = (typeof RELATION_KINDS)[number];
export type LinkRole = (typeof LINK_ROLES)[number];

export const statusEnum = pgEnum('tasks_status', STATUSES);
export const pageStatusEnum = pgEnum('tasks_page_status', PAGE_STATUSES);
export const priorityEnum = pgEnum('tasks_priority', PRIORITIES);
export const typeEnum = pgEnum('tasks_type', TYPES);
export const assigneeKindEnum = pgEnum('tasks_assignee_kind', ASSIGNEE_KINDS);
export const linkKindEnum = pgEnum('tasks_link_kind', LINK_KINDS);
export const eventKindEnum = pgEnum('tasks_event_kind', EVENT_KINDS);
export const relationKindEnum = pgEnum('tasks_relation_kind', RELATION_KINDS);
export const linkRoleEnum = pgEnum('tasks_link_role', LINK_ROLES);

export const taskVector = (title: unknown, body: unknown) =>
  sql`(setweight(to_tsvector('english', ${title}), 'A') || setweight(to_tsvector('english', ${body}), 'B'))`;

export const commentVector = (body: unknown) => sql`to_tsvector('english', ${body})`;

const createdAt = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow();

export const boards = pgTable(
  'tasks_boards',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    key: text('key').notNull().unique(),
    name: text('name').notNull(),
    repo: text('repo'),
    nextNumber: integer('next_number').notNull().default(1),
    createdAt: createdAt(),
  },
  (table) => [check('tasks_boards_key', sql`${table.key} ~ '^[a-z][a-z0-9]{0,15}$'`)],
);

export const tasks = pgTable(
  'tasks_tasks',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    boardId: uuid('board_id')
      .notNull()
      .references(() => boards.id, { onDelete: 'cascade' }),
    number: integer('number').notNull(),
    type: typeEnum('type').notNull().default('task'),
    parentId: uuid('parent_id').references((): AnyPgColumn => tasks.id, { onDelete: 'set null' }),
    title: text('title').notNull(),
    body: text('body').notNull().default(''),
    status: statusEnum('status').notNull().default('todo'),
    priority: priorityEnum('priority').notNull().default('medium'),
    labels: text('labels')
      .array()
      .notNull()
      .default(sql`'{}'`),
    applications: text('applications')
      .array()
      .notNull()
      .default(sql`'{}'`),
    dueDate: date('due_date'),
    estimate: integer('estimate'),
    rank: text('rank').notNull(),
    automationKey: text('automation_key'),
    createdBy: text('created_by').notNull(),
    createdAt: createdAt(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    unique('tasks_tasks_board_number').on(table.boardId, table.number),
    index('tasks_tasks_board_status').on(
      table.boardId,
      table.status,
      table.priority.desc(),
      table.number,
    ),
    index('tasks_tasks_labels').using('gin', table.labels),
    index('tasks_tasks_applications').using('gin', table.applications),
    index('tasks_tasks_title_trgm').using('gin', sql`${table.title} gin_trgm_ops`),
    index('tasks_tasks_body_trgm').using('gin', sql`${table.body} gin_trgm_ops`),
    index('tasks_tasks_search').using('gin', taskVector(table.title, table.body)),
    index('tasks_tasks_board_rank').on(table.boardId, table.rank),
    index('tasks_tasks_parent').on(table.parentId),
    index('tasks_tasks_automation_key')
      .on(table.boardId, table.automationKey)
      .where(sql`${table.automationKey} is not null`),
    check('tasks_tasks_estimate', sql`${table.estimate} >= 0`),
    check('tasks_tasks_title', sql`length(${table.title}) between 1 and 300`),
  ],
);

export const users = pgTable(
  'tasks_users',
  {
    kind: assigneeKindEnum('kind').notNull(),
    name: text('name').notNull(),
    displayName: text('display_name'),
    disabled: boolean('disabled').notNull().default(false),
    createdBy: text('created_by').notNull(),
    createdAt: createdAt(),
    lastSeenAt: timestamp('last_seen_at', { withTimezone: true }),
  },
  (table) => [
    primaryKey({ columns: [table.kind, table.name] }),
    check('tasks_users_name_length', sql`length(${table.name}) between 1 and 100`),
  ],
);

export const assignees = pgTable(
  'tasks_assignees',
  {
    taskId: uuid('task_id')
      .notNull()
      .references(() => tasks.id, { onDelete: 'cascade' }),
    kind: assigneeKindEnum('kind').notNull(),
    name: text('name').notNull(),
    assignedBy: text('assigned_by').notNull(),
    assignedAt: timestamp('assigned_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.taskId, table.kind, table.name] }),
    index('tasks_assignees_name').on(table.kind, table.name),
    foreignKey({
      name: 'tasks_assignees_user',
      columns: [table.kind, table.name],
      foreignColumns: [users.kind, users.name],
    }).onUpdate('cascade'),
    check('tasks_assignees_name_length', sql`length(${table.name}) between 1 and 100`),
  ],
);

export const relations = pgTable(
  'tasks_relations',
  {
    taskId: uuid('task_id')
      .notNull()
      .references(() => tasks.id, { onDelete: 'cascade' }),
    kind: relationKindEnum('kind').notNull(),
    otherId: uuid('other_id')
      .notNull()
      .references(() => tasks.id, { onDelete: 'cascade' }),
    createdBy: text('created_by').notNull(),
    createdAt: createdAt(),
  },
  (table) => [
    primaryKey({ columns: [table.taskId, table.kind, table.otherId] }),
    index('tasks_relations_other').on(table.otherId),
    check('tasks_relations_self', sql`${table.taskId} <> ${table.otherId}`),
    check(
      'tasks_relations_ordered',
      sql`${table.kind} <> 'relates' or ${table.taskId} < ${table.otherId}`,
    ),
  ],
);

export const links = pgTable(
  'tasks_links',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    taskId: uuid('task_id')
      .notNull()
      .references(() => tasks.id, { onDelete: 'cascade' }),
    kind: linkKindEnum('kind').notNull(),
    role: linkRoleEnum('role').notNull().default('work'),
    ref: text('ref').notNull(),
    url: text('url'),
    title: text('title'),
    createdAt: createdAt(),
  },
  (table) => [unique('tasks_links_task_ref').on(table.taskId, table.kind, table.ref)],
);

export const events = pgTable(
  'tasks_events',
  {
    id: bigint('id', { mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
    taskId: uuid('task_id')
      .notNull()
      .references(() => tasks.id, { onDelete: 'cascade' }),
    kind: eventKindEnum('kind').notNull(),
    actor: text('actor').notNull(),
    body: text('body'),
    detail: jsonb('detail').$type<Record<string, unknown>>().notNull().default({}),
    createdAt: createdAt(),
  },
  (table) => [index('tasks_events_task').on(table.taskId, table.id.desc())],
);

export const comments = pgTable(
  'tasks_comments',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    taskId: uuid('task_id')
      .notNull()
      .references(() => tasks.id, { onDelete: 'cascade' }),
    author: text('author').notNull(),
    agent: text('agent'),
    body: text('body').notNull(),
    createdAt: createdAt(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('tasks_comments_task').on(table.taskId, table.createdAt),
    check('tasks_comments_body', sql`length(${table.body}) between 1 and 20000`),
    index('tasks_comments_search').using('gin', commentVector(table.body)),
  ],
);

export const automations = pgTable(
  'tasks_automations',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    boardId: uuid('board_id')
      .notNull()
      .references(() => boards.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    slug: text('slug').notNull(),
    enabled: boolean('enabled').notNull().default(true),
    trigger: text('trigger').notNull(),
    key: text('key'),
    conditions: jsonb('conditions').$type<unknown>().notNull().default({ mode: 'all', rules: [] }),
    actions: jsonb('actions').$type<unknown>().notNull().default([]),
    createdBy: text('created_by').notNull(),
    createdAt: createdAt(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    lastRunAt: timestamp('last_run_at', { withTimezone: true }),
  },
  (table) => [
    unique('tasks_automations_board_name').on(table.boardId, table.name),
    unique('tasks_automations_board_slug').on(table.boardId, table.slug),
    check('tasks_automations_slug', sql`${table.slug} ~ '^[a-z0-9][a-z0-9-]{0,62}$'`),
    index('tasks_automations_trigger').on(table.trigger),
    check('tasks_automations_name', sql`length(${table.name}) between 1 and 100`),
  ],
);

export const automationEvents = pgTable(
  'tasks_automation_events',
  {
    id: bigint('id', { mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
    trigger: text('trigger').notNull(),
    dedupeKey: text('dedupe_key').notNull().unique(),
    summary: text('summary').notNull(),
    payload: jsonb('payload').$type<Record<string, unknown>>().notNull(),
    receivedAt: timestamp('received_at', { withTimezone: true }).notNull().defaultNow(),
    processedAt: timestamp('processed_at', { withTimezone: true }),
    attempts: integer('attempts').notNull().default(0),
    error: text('error'),
  },
  (table) => [
    index('tasks_automation_events_pending')
      .on(table.id)
      .where(sql`${table.processedAt} is null`),
    index('tasks_automation_events_trigger').on(table.trigger, table.id.desc()),
  ],
);

export const RUN_STATUSES = ['applied', 'skipped', 'failed'] as const;
export type RunStatus = (typeof RUN_STATUSES)[number];
export const runStatusEnum = pgEnum('tasks_automation_run_status', RUN_STATUSES);

export const automationRuns = pgTable(
  'tasks_automation_runs',
  {
    id: bigint('id', { mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
    automationId: uuid('automation_id')
      .notNull()
      .references(() => automations.id, { onDelete: 'cascade' }),
    eventId: bigint('event_id', { mode: 'number' })
      .notNull()
      .references(() => automationEvents.id, { onDelete: 'cascade' }),
    status: runStatusEnum('status').notNull(),
    taskIds: uuid('task_ids')
      .array()
      .notNull()
      .default(sql`'{}'`),
    actions: jsonb('actions').$type<unknown[]>().notNull().default([]),
    error: text('error'),
    createdAt: createdAt(),
  },
  (table) => [
    index('tasks_automation_runs_automation').on(table.automationId, table.id.desc()),
    index('tasks_automation_runs_tasks').using('gin', table.taskIds),
  ],
);

export const automationState = pgTable('tasks_automation_state', {
  key: text('key').primaryKey(),
  value: jsonb('value').$type<unknown>().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const applications = pgTable(
  'tasks_applications',
  {
    name: text('name').primaryKey(),
    seenAt: timestamp('seen_at', { withTimezone: true }).notNull().defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (table) => [check('tasks_applications_name', sql`${table.name} ~ '^[a-z0-9][a-z0-9-]{0,62}$'`)],
);

export const spaces = pgTable(
  'tasks_spaces',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    key: text('key').notNull().unique(),
    name: text('name').notNull(),
    boardId: uuid('board_id').references(() => boards.id, { onDelete: 'set null' }),
    createdAt: createdAt(),
  },
  (table) => [check('tasks_spaces_key', sql`${table.key} ~ '^[a-z][a-z0-9]{0,15}$'`)],
);

export const pages = pgTable(
  'tasks_pages',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    spaceId: uuid('space_id')
      .notNull()
      .references(() => spaces.id, { onDelete: 'cascade' }),
    parentId: uuid('parent_id').references((): AnyPgColumn => pages.id, { onDelete: 'set null' }),
    position: text('position').notNull(),
    slug: text('slug').notNull(),
    title: text('title').notNull(),
    status: pageStatusEnum('status').notNull().default('active'),
    labels: text('labels')
      .array()
      .notNull()
      .default(sql`'{}'`),
    applications: text('applications')
      .array()
      .notNull()
      .default(sql`'{}'`),
    body: text('body').notNull().default(''),
    version: integer('version').notNull().default(1),
    legacyRef: text('legacy_ref').unique(),
    createdBy: text('created_by').notNull(),
    createdAt: createdAt(),
    updatedBy: text('updated_by').notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    unique('tasks_pages_space_slug').on(table.spaceId, table.slug),
    index('tasks_pages_tree').on(table.spaceId, table.parentId, table.position),
    index('tasks_pages_labels').using('gin', table.labels),
    index('tasks_pages_applications').using('gin', table.applications),
    index('tasks_pages_title_trgm').using('gin', sql`${table.title} gin_trgm_ops`),
    index('tasks_pages_search').using('gin', taskVector(table.title, table.body)),
    check('tasks_pages_slug', sql`${table.slug} ~ '^[a-z0-9][a-z0-9-]{0,99}$'`),
    check('tasks_pages_title', sql`length(${table.title}) between 1 and 300`),
    check('tasks_pages_body', sql`length(${table.body}) <= 500000`),
  ],
);

export const pageVersions = pgTable(
  'tasks_page_versions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    pageId: uuid('page_id')
      .notNull()
      .references(() => pages.id, { onDelete: 'cascade' }),
    version: integer('version').notNull(),
    title: text('title').notNull(),
    objectKey: text('object_key'),
    size: integer('size').notNull(),
    sha256: text('sha256').notNull(),
    author: text('author').notNull(),
    message: text('message'),
    createdAt: createdAt(),
  },
  (table) => [unique('tasks_page_versions_page_version').on(table.pageId, table.version)],
);

export const pageLinks = pgTable(
  'tasks_page_links',
  {
    taskId: uuid('task_id')
      .notNull()
      .references(() => tasks.id, { onDelete: 'cascade' }),
    pageId: uuid('page_id')
      .notNull()
      .references(() => pages.id, { onDelete: 'cascade' }),
    createdBy: text('created_by').notNull(),
    createdAt: createdAt(),
  },
  (table) => [
    primaryKey({ columns: [table.taskId, table.pageId] }),
    index('tasks_page_links_page').on(table.pageId),
  ],
);

export const pageRelations = pgTable(
  'tasks_page_relations',
  {
    pageId: uuid('page_id')
      .notNull()
      .references(() => pages.id, { onDelete: 'cascade' }),
    relatedId: uuid('related_id')
      .notNull()
      .references(() => pages.id, { onDelete: 'cascade' }),
    createdBy: text('created_by').notNull(),
    createdAt: createdAt(),
  },
  (table) => [
    primaryKey({ columns: [table.pageId, table.relatedId] }),
    index('tasks_page_relations_related').on(table.relatedId),
    check('tasks_page_relations_ordered', sql`${table.pageId} < ${table.relatedId}`),
  ],
);

export type ReleaseHeadRole = 'revision' | 'image';

export interface ReleaseHead {
  repository: string;
  sha: string;
  role: ReleaseHeadRole;
  image?: string;
  previousSha?: string;
}

export const releases = pgTable(
  'tasks_releases',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    app: text('app').notNull(),
    name: text('name').notNull(),
    number: integer('number').notNull(),
    repository: text('repository').notNull(),
    revision: text('revision').notNull(),
    previousRevision: text('previous_revision').notNull(),
    heads: jsonb('heads').$type<ReleaseHead[]>().notNull(),
    truncated: boolean('truncated').notNull().default(false),
    pageId: uuid('page_id').references(() => pages.id, { onDelete: 'set null' }),
    createdAt: createdAt(),
  },
  (table) => [
    unique('tasks_releases_app_revision').on(table.app, table.revision),
    unique('tasks_releases_app_name').on(table.app, table.name),
    index('tasks_releases_app_created').on(table.app, table.createdAt.desc()),
    index('tasks_releases_created').on(table.createdAt.desc()),
  ],
);

export const releaseTasks = pgTable(
  'tasks_release_tasks',
  {
    releaseId: uuid('release_id')
      .notNull()
      .references(() => releases.id, { onDelete: 'cascade' }),
    taskId: uuid('task_id')
      .notNull()
      .references(() => tasks.id, { onDelete: 'cascade' }),
  },
  (table) => [
    primaryKey({ columns: [table.releaseId, table.taskId] }),
    index('tasks_release_tasks_task').on(table.taskId),
  ],
);

export const releaseCommits = pgTable(
  'tasks_release_commits',
  {
    releaseId: uuid('release_id')
      .notNull()
      .references(() => releases.id, { onDelete: 'cascade' }),
    position: integer('position').notNull(),
    repository: text('repository').notNull(),
    sha: text('sha').notNull(),
    title: text('title').notNull(),
    author: text('author').notNull(),
    committedAt: timestamp('committed_at', { withTimezone: true }),
  },
  (table) => [primaryKey({ columns: [table.releaseId, table.repository, table.sha] })],
);

export type Space = typeof spaces.$inferSelect;
export type Page = typeof pages.$inferSelect;
export type PageVersion = typeof pageVersions.$inferSelect;
export type Board = typeof boards.$inferSelect;
export type Task = typeof tasks.$inferSelect;
export type User = typeof users.$inferSelect;
export type Application = typeof applications.$inferSelect;
export type Assignee = typeof assignees.$inferSelect;
export type Link = typeof links.$inferSelect;
export type Relation = typeof relations.$inferSelect;
export type Event = typeof events.$inferSelect;
export type Comment = typeof comments.$inferSelect;
export type Automation = typeof automations.$inferSelect;
export type AutomationEvent = typeof automationEvents.$inferSelect;
export type AutomationRun = typeof automationRuns.$inferSelect;
export type Release = typeof releases.$inferSelect;
export type ReleaseCommit = typeof releaseCommits.$inferSelect;
