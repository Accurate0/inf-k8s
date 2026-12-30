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
export const PRIORITIES = ['low', 'medium', 'high', 'critical'] as const;
export const TYPES = ['task', 'bug', 'story', 'epic'] as const;
export const ASSIGNEE_KINDS = ['user', 'agent'] as const;
export const LINK_KINDS = ['repo', 'branch', 'commit', 'pr', 'run', 'url'] as const;
export const EVENT_KINDS = [
  'created',
  'edited',
  'status',
  'assigned',
  'unassigned',
  'parent',
  'link',
  'dependency',
] as const;

export type Status = (typeof STATUSES)[number];
export type Priority = (typeof PRIORITIES)[number];
export type TaskType = (typeof TYPES)[number];
export type AssigneeKind = (typeof ASSIGNEE_KINDS)[number];
export type LinkKind = (typeof LINK_KINDS)[number];
export type EventKind = (typeof EVENT_KINDS)[number];

export const statusEnum = pgEnum('tasks_status', STATUSES);
export const priorityEnum = pgEnum('tasks_priority', PRIORITIES);
export const typeEnum = pgEnum('tasks_type', TYPES);
export const assigneeKindEnum = pgEnum('tasks_assignee_kind', ASSIGNEE_KINDS);
export const linkKindEnum = pgEnum('tasks_link_kind', LINK_KINDS);
export const eventKindEnum = pgEnum('tasks_event_kind', EVENT_KINDS);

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
    index('tasks_tasks_board_rank').on(table.boardId, table.rank),
    index('tasks_tasks_parent').on(table.parentId),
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

export const dependencies = pgTable(
  'tasks_dependencies',
  {
    taskId: uuid('task_id')
      .notNull()
      .references(() => tasks.id, { onDelete: 'cascade' }),
    blockedById: uuid('blocked_by_id')
      .notNull()
      .references(() => tasks.id, { onDelete: 'cascade' }),
    createdAt: createdAt(),
  },
  (table) => [
    primaryKey({ columns: [table.taskId, table.blockedById] }),
    index('tasks_dependencies_blocked_by').on(table.blockedById),
    check('tasks_dependencies_self', sql`${table.taskId} <> ${table.blockedById}`),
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
  ],
);

export type Board = typeof boards.$inferSelect;
export type Task = typeof tasks.$inferSelect;
export type User = typeof users.$inferSelect;
export type Assignee = typeof assignees.$inferSelect;
export type Link = typeof links.$inferSelect;
export type Event = typeof events.$inferSelect;
export type Comment = typeof comments.$inferSelect;
