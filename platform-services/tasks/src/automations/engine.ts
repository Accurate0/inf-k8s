import { and, asc, count, eq, gt, gte, inArray, isNull, lt, lte, sql } from 'drizzle-orm';
import type pg from 'pg';
import type { Db } from '../db.ts';
import { forgejoTarget } from '../links.ts';
import { AUTOMATION_USER, type Caller, parseRef, type Store, type TaskView } from '../store.ts';
import {
  type Automation,
  type AutomationEvent,
  automationEvents,
  automationRuns,
  automationState,
  automations,
  boards,
  events,
  users,
  PRIORITIES,
  type Priority,
  type RunStatus,
  STATUSES,
  type Status,
  TYPES,
  type TaskType,
} from '../tables.ts';
import { DEFAULT_RULES } from './defaults.ts';
import type { Ancestry } from './forgejo.ts';
import {
  type Action,
  type CreateTaskAction,
  checkDefinition,
  type Definition,
  matches,
  PR_TRIGGERS,
  render,
  slugify,
  TASK_TRIGGERS,
  type Trigger,
} from './rules.ts';
import type { Head, IncomingEvent } from './sources.ts';

export interface ActionOutcome {
  type: Action['type'];
  task?: string;
  outcome: 'applied' | 'unchanged' | 'duplicate' | 'no task' | 'planned' | 'failed';
  detail?: Record<string, unknown>;
  error?: string;
}

export interface RunResult {
  matched: boolean;
  status: RunStatus;
  taskIds: string[];
  actions: ActionOutcome[];
  error?: string;
}

export interface EngineOptions {
  pollMs?: number;
  pruneAfterDays?: number;
  maxAttempts?: number;
  commitURL?: (repository: string, sha: string) => string;
}

const LOCK = 7_348_212;
const BATCH = 50;
const TASK_EVENT_BATCH = 500;
const RATE_WINDOW_MS = 10 * 60_000;
const RATE_LIMIT = 5;
const PRUNE_EVERY_MS = 60 * 60_000;
const CURSOR = 'task-events';
const APP = /^[a-z0-9][a-z0-9-]{0,62}$/;

const TASK_EVENT_TRIGGERS: Record<string, Trigger> = {
  created: 'task.created',
  status: 'task.status',
  assigned: 'task.assigned',
  link: 'task.linked',
  relation: 'task.related',
};

const LIVENESS_KINDS = new Set(['status', 'link', 'edited', 'created']);

const upper = (value: string) => value.toUpperCase();

const inList = <T extends string>(value: string, list: readonly T[]): T | undefined =>
  list.includes(value.toLowerCase() as T) ? (value.toLowerCase() as T) : undefined;

const errorText = (error: unknown) => (error instanceof Error ? error.message : String(error));

const refOf = (view: TaskView) => `${view.boardKey}-${view.number}`;

export const automationActor = (slug: string) => `${AUTOMATION_USER}/${slug}`;

export class Engine {
  readonly #db: Db;
  readonly #pool: pg.Pool;
  readonly #store: Store;
  readonly #ancestry: Ancestry;
  readonly #pollMs: number;
  readonly #pruneAfterDays: number;
  readonly #maxAttempts: number;
  readonly #commitURL: EngineOptions['commitURL'];
  readonly #seeded = new Set<string>();
  #prunedAt = 0;
  #running = false;
  #wake: (() => void) | undefined;
  #loop: Promise<void> | undefined;

  constructor(
    db: Db,
    pool: pg.Pool,
    store: Store,
    ancestry: Ancestry,
    options: EngineOptions = {},
  ) {
    this.#db = db;
    this.#pool = pool;
    this.#store = store;
    this.#ancestry = ancestry;
    this.#pollMs = options.pollMs ?? 10_000;
    this.#pruneAfterDays = options.pruneAfterDays ?? 30;
    this.#maxAttempts = options.maxAttempts ?? 5;
    this.#commitURL = options.commitURL;
  }

  start(): void {
    if (this.#running) {
      return;
    }

    this.#running = true;
    this.#loop = (async () => {
      while (this.#running) {
        try {
          await this.tick();
        } catch (error) {
          console.error(`automations: ${errorText(error)}`);
        }

        await new Promise<void>((resolve) => {
          const timer = setTimeout(resolve, this.#pollMs);
          this.#wake = () => {
            clearTimeout(timer);
            resolve();
          };
        });
        this.#wake = undefined;
      }
    })();
  }

  async stop(): Promise<void> {
    this.#running = false;
    this.#wake?.();
    await this.#loop;
  }

  nudge(): void {
    this.#wake?.();
  }

  async ingest(incoming: IncomingEvent[]): Promise<number> {
    if (!incoming.length) {
      return 0;
    }

    const inserted = await this.#db
      .insert(automationEvents)
      .values(
        incoming.map((event) => ({
          trigger: event.trigger,
          dedupeKey: event.dedupeKey,
          summary: event.summary.slice(0, 300),
          payload: event.payload,
        })),
      )
      .onConflictDoNothing({ target: automationEvents.dedupeKey })
      .returning({ id: automationEvents.id });
    if (inserted.length) {
      this.nudge();
    }
    return inserted.length;
  }

  async tick(): Promise<number> {
    const client = await this.#pool.connect();
    try {
      const { rows } = await client.query<{ locked: boolean }>(
        'select pg_try_advisory_lock($1) as locked',
        [LOCK],
      );
      if (!rows[0]?.locked) {
        return 0;
      }

      try {
        await this.#seedDefaults();
        await this.#ingestTaskEvents();

        let processed = 0;
        for (;;) {
          const batch = await this.#pending();
          if (!batch.length) {
            break;
          }
          for (const event of batch) {
            await this.#process(event);
            processed += 1;
          }
        }

        await this.#prune();
        return processed;
      } finally {
        await client.query('select pg_advisory_unlock($1)', [LOCK]).catch(() => {});
      }
    } finally {
      client.release();
    }
  }

  async seedBoard(boardId: string, createdBy = 'system'): Promise<void> {
    const legacy = `defaults:${boardId}`;
    const flagOf = (slug: string) => `defaults:${boardId}:${slug}`;
    const rules = DEFAULT_RULES.map((rule) => ({ ...rule, slug: slugify(rule.name) }));
    const done = new Set(
      (
        await this.#db
          .select({ key: automationState.key })
          .from(automationState)
          .where(inArray(automationState.key, [legacy, ...rules.map((rule) => flagOf(rule.slug))]))
      ).map((row) => row.key),
    );
    const missing = rules.filter(
      (rule) => !done.has(flagOf(rule.slug)) && !(rule.legacy && done.has(legacy)),
    );

    if (missing.length) {
      await this.#db.transaction(async (tx) => {
        await tx
          .insert(automations)
          .values(
            missing.map((rule) => ({
              boardId,
              name: rule.name,
              slug: rule.slug,
              trigger: rule.trigger,
              key: rule.key,
              conditions: rule.conditions,
              actions: rule.actions,
              createdBy,
            })),
          )
          .onConflictDoNothing();
        await tx
          .insert(automationState)
          .values(missing.map((rule) => ({ key: flagOf(rule.slug), value: true })))
          .onConflictDoNothing();
      });
    }
    this.#seeded.add(boardId);
  }

  async dryRun(
    automation: { boardId: string; name: string; slug: string } & Definition,
    eventId: number,
  ) {
    const [event] = await this.#db
      .select()
      .from(automationEvents)
      .where(eq(automationEvents.id, eventId));
    if (!event) {
      return undefined;
    }

    const boardKey = await this.#boardKey(automation.boardId);
    return this.#run({ ...automation, boardKey, id: '' }, event, false);
  }

  async #seedDefaults(): Promise<void> {
    await this.#db
      .insert(users)
      .values({
        kind: 'automation',
        name: AUTOMATION_USER,
        displayName: 'Automation',
        createdBy: 'system',
      })
      .onConflictDoNothing();

    const rows = await this.#db.select({ id: boards.id }).from(boards);
    for (const row of rows) {
      if (!this.#seeded.has(row.id)) {
        await this.seedBoard(row.id);
      }
    }
  }

  async #ingestTaskEvents(): Promise<void> {
    const [state] = await this.#db
      .select()
      .from(automationState)
      .where(eq(automationState.key, CURSOR));
    if (!state) {
      const [latest] = await this.#db
        .select({ id: sql<number | null>`max(${events.id})` })
        .from(events);
      await this.#setState(CURSOR, Number(latest?.id ?? 0));
      return;
    }

    const cursor = Number(state.value);
    const rows = await this.#db
      .select({ event: events })
      .from(events)
      .where(gt(events.id, cursor))
      .orderBy(asc(events.id))
      .limit(TASK_EVENT_BATCH);
    if (!rows.length) {
      return;
    }

    const incoming: IncomingEvent[] = [];
    const touched = new Set<string>();
    for (const { event } of rows) {
      if (LIVENESS_KINDS.has(event.kind)) {
        touched.add(event.taskId);
      }

      const trigger = TASK_EVENT_TRIGGERS[event.kind];
      const detail = event.detail;
      if (
        !trigger ||
        (event.kind === 'link' && detail.action !== 'add') ||
        (event.kind === 'relation' && (detail.action !== 'add' || detail.direction !== 'outward'))
      ) {
        continue;
      }

      const view = await this.#store.taskById(event.taskId);
      if (!view) {
        continue;
      }

      const snapshot = await this.#snapshot(view);
      incoming.push({
        trigger,
        dedupeKey: `task-event:${event.id}`,
        summary: `${snapshot.ref} ${trigger.slice(5)} by ${event.actor}`,
        payload: { task: snapshot, actor: event.actor, change: this.#change(event.kind, detail) },
      });
    }

    await this.ingest(incoming);
    await this.#setState(CURSOR, rows.at(-1)!.event.id);

    for (const taskId of touched) {
      await this.#checkLive(taskId).catch((error) =>
        console.error(`automations: live check ${taskId}: ${errorText(error)}`),
      );
    }
  }

  #change(kind: string, detail: Record<string, unknown>): Record<string, unknown> {
    switch (kind) {
      case 'status':
        return { from: upper(String(detail.from ?? '')), to: upper(String(detail.to ?? '')) };
      case 'assigned':
        return { kind: upper(String(detail.kind ?? '')), name: detail.name ?? '' };
      case 'link':
        return {
          kind: upper(String(detail.kind ?? '')),
          ref: detail.ref ?? '',
          role: upper(String(detail.role ?? 'work')),
        };
      case 'relation':
        return {
          kind: upper(String(detail.kind ?? '')),
          direction: upper(String(detail.direction ?? '')),
          other: detail.other ?? '',
        };
      default:
        return {};
    }
  }

  async #snapshot(view: TaskView): Promise<Record<string, unknown> & { ref: string }> {
    const parent = view.parentId ? await this.#store.taskById(view.parentId) : undefined;
    return {
      ref: refOf(view),
      board: view.boardKey,
      title: view.title,
      type: upper(view.type),
      status: upper(view.status),
      priority: upper(view.priority),
      labels: view.labels,
      applications: view.applications,
      assignees: view.assignees.map((assignee) => assignee.name),
      parent: parent ? refOf(parent) : '',
    };
  }

  async #pending(): Promise<AutomationEvent[]> {
    return this.#db
      .select()
      .from(automationEvents)
      .where(
        and(isNull(automationEvents.processedAt), lt(automationEvents.attempts, this.#maxAttempts)),
      )
      .orderBy(asc(automationEvents.id))
      .limit(BATCH);
  }

  async #process(event: AutomationEvent): Promise<void> {
    try {
      if (event.trigger === 'app.live') {
        await this.#recordLive(event.payload);
      }

      for (const rule of await this.#rulesFor(event)) {
        const result = await this.#run(rule, event, true).catch((error): RunResult => ({
          matched: true,
          status: 'failed',
          taskIds: [],
          actions: [],
          error: errorText(error),
        }));
        if (result.matched) {
          await this.#record(rule.id, event.id, result);
        }
      }

      await this.#db
        .update(automationEvents)
        .set({ processedAt: new Date(), attempts: event.attempts + 1, error: null })
        .where(eq(automationEvents.id, event.id));
    } catch (error) {
      const attempts = event.attempts + 1;
      console.error(`automations: event ${event.id} attempt ${attempts}: ${errorText(error)}`);
      await this.#db
        .update(automationEvents)
        .set({
          attempts,
          error: errorText(error),
          processedAt: attempts >= this.#maxAttempts ? new Date() : null,
        })
        .where(eq(automationEvents.id, event.id));
    }
  }

  async #rulesFor(
    event: AutomationEvent,
  ): Promise<(Automation & { boardKey: string } & Definition)[]> {
    const rows = await this.#db
      .select({ automation: automations, boardKey: boards.key, boardRepo: boards.repo })
      .from(automations)
      .innerJoin(boards, eq(boards.id, automations.boardId))
      .where(and(eq(automations.trigger, event.trigger), eq(automations.enabled, true)))
      .orderBy(asc(automations.createdAt));

    const trigger = event.trigger as Trigger;
    const payload = event.payload;
    const boardsOf = (): Set<string> | undefined => {
      if (TASK_TRIGGERS.includes(trigger)) {
        return new Set([String((payload.task as { board?: string } | undefined)?.board ?? '')]);
      }
      if (trigger === 'commit.pushed') {
        const refs = Array.isArray(payload.refs) ? (payload.refs as string[]) : [];
        return new Set(refs.map((ref) => ref.split('-')[0]!));
      }
      return undefined;
    };
    const scope = boardsOf();
    const repository = PR_TRIGGERS.includes(trigger)
      ? String((payload.pr as { repository?: string } | undefined)?.repository ?? '').toLowerCase()
      : undefined;

    return rows.flatMap(({ automation, boardKey, boardRepo }) => {
      if (scope && !scope.has(boardKey)) {
        return [];
      }
      if (repository !== undefined && (boardRepo ?? '').toLowerCase() !== repository) {
        return [];
      }
      try {
        return [{ ...automation, boardKey, ...checkDefinition(automation) }];
      } catch (error) {
        console.error(`automations: rule ${automation.name} is invalid: ${errorText(error)}`);
        return [];
      }
    });
  }

  async #run(
    rule: {
      id: string;
      boardId: string;
      boardKey: string;
      name: string;
      slug: string;
    } & Definition,
    event: AutomationEvent,
    apply: boolean,
  ): Promise<RunResult> {
    const payload = event.payload;
    const result: RunResult = { matched: false, status: 'skipped', taskIds: [], actions: [] };
    if (!matches(rule.conditions, payload)) {
      return result;
    }
    result.matched = true;

    const actor = automationActor(rule.slug);
    if (payload.actor === actor) {
      result.error = 'the event came from this rule';
      return result;
    }

    const key = rule.key ? render(rule.key, payload).trim() : '';
    const existing = key ? await this.#store.openByKey(rule.boardId, key) : undefined;
    let targets = await this.#targets(rule, event.trigger as Trigger, payload, existing);

    if (apply && rule.id) {
      for (const target of targets) {
        if (await this.#limited(rule.id, target.id)) {
          result.error = `${refOf(target)} hit the limit of ${RATE_LIMIT} runs in 10 minutes`;
          return result;
        }
      }
    }

    const caller: Caller = { name: AUTOMATION_USER, agent: rule.slug, automation: true };
    try {
      for (const action of rule.actions) {
        if (action.type === 'create_task') {
          const outcome = await this.#createTask(
            rule,
            action,
            payload,
            key,
            existing,
            caller,
            apply,
          );
          result.actions.push(outcome.outcome);
          targets = outcome.targets;
          continue;
        }

        if (!targets.length) {
          result.actions.push({ type: action.type, outcome: 'no task' });
          continue;
        }

        for (const target of targets) {
          result.actions.push(await this.#apply(action, target, payload, caller, apply));
        }
      }
    } catch (error) {
      result.status = 'failed';
      result.error = errorText(error);
    }

    result.taskIds = [...new Set(targets.map((target) => target.id))];
    if (result.status !== 'failed') {
      result.status = result.actions.some((action) =>
        ['applied', 'duplicate', 'planned'].includes(action.outcome),
      )
        ? 'applied'
        : 'skipped';
    }
    return result;
  }

  async #targets(
    rule: { boardKey: string },
    trigger: Trigger,
    payload: Record<string, unknown>,
    existing: TaskView | undefined,
  ): Promise<TaskView[]> {
    if (TASK_TRIGGERS.includes(trigger)) {
      const ref = (payload.task as { ref?: string } | undefined)?.ref;
      const view = ref ? await this.#store.task(ref) : undefined;
      return view ? [view] : [];
    }

    if (trigger === 'commit.pushed') {
      const refs = Array.isArray(payload.refs) ? (payload.refs as string[]) : [];
      const views = await Promise.all(
        refs
          .filter((ref) => parseRef(ref).board === rule.boardKey)
          .map((ref) => this.#store.task(ref)),
      );
      return views.filter((view): view is TaskView => view !== undefined);
    }

    return existing ? [existing] : [];
  }

  async #createTask(
    rule: { boardKey: string; name: string },
    action: CreateTaskAction,
    payload: Record<string, unknown>,
    key: string,
    existing: TaskView | undefined,
    caller: Caller,
    apply: boolean,
  ): Promise<{ outcome: ActionOutcome; targets: TaskView[] }> {
    if (existing) {
      const body = action.duplicateComment ? render(action.duplicateComment, payload).trim() : '';
      if (body && apply) {
        await this.#store.addComment(refOf(existing), body, caller);
      }
      return {
        outcome: {
          type: 'create_task',
          task: refOf(existing),
          outcome: 'duplicate',
          detail: body ? { comment: body } : undefined,
        },
        targets: [existing],
      };
    }

    const title = render(action.title, payload).trim().slice(0, 300) || rule.name;
    const input = {
      board: rule.boardKey,
      title,
      body: render(action.body ?? '', payload),
      type: inList<TaskType>(render(action.taskType ?? 'TASK', payload), TYPES) ?? 'task',
      status: action.status ? inList<Status>(render(action.status, payload), STATUSES) : null,
      priority:
        inList<Priority>(render(action.priority ?? 'MEDIUM', payload), PRIORITIES) ?? 'medium',
      labels: (action.labels ?? []).map((label) => render(label, payload).trim()).filter(Boolean),
      applications: await this.#store.liveApplications(
        (action.applications ?? [])
          .map((name) => render(name, payload).trim().toLowerCase())
          .filter((name) => APP.test(name)),
      ),
      assignees: [],
      blockedBy: [],
      automationKey: key || null,
    };

    if (!apply) {
      return {
        outcome: {
          type: 'create_task',
          outcome: 'planned',
          detail: { ...input, assignees: undefined, blockedBy: undefined },
        },
        targets: [],
      };
    }

    const created = await this.#store.createTask(input, caller);
    return {
      outcome: { type: 'create_task', task: refOf(created), outcome: 'applied' },
      targets: [created],
    };
  }

  async #apply(
    action: Exclude<Action, CreateTaskAction>,
    target: TaskView,
    payload: Record<string, unknown>,
    caller: Caller,
    apply: boolean,
  ): Promise<ActionOutcome> {
    const ref = refOf(target);
    const done = (changed: boolean, detail?: Record<string, unknown>): ActionOutcome => ({
      type: action.type,
      task: ref,
      outcome: changed ? (apply ? 'applied' : 'planned') : 'unchanged',
      detail,
    });

    switch (action.type) {
      case 'comment': {
        const body = render(action.body, payload).trim();
        if (!body) {
          return done(false);
        }
        if (apply) {
          await this.#store.addComment(ref, body, caller);
        }
        return done(true, { body });
      }

      case 'move': {
        const status = action.status.toLowerCase() as Status;
        if (target.status === status) {
          return done(false, { status: action.status });
        }
        if (apply) {
          await this.#store.moveTask(ref, status, {}, caller);
        }
        return done(true, { from: upper(target.status), to: action.status });
      }

      case 'assign': {
        const name = render(action.name, payload).trim();
        const kind = action.kind === 'AGENT' ? 'agent' : 'user';
        if (target.assignees.some((assignee) => assignee.kind === kind && assignee.name === name)) {
          return done(false, { name });
        }
        if (apply) {
          await this.#store.assign(ref, { kind, name }, caller);
        }
        return done(true, { kind: action.kind, name });
      }

      case 'label': {
        const add = (action.add ?? []).map((label) => render(label, payload).trim().toLowerCase());
        const remove = new Set(
          (action.remove ?? []).map((label) => render(label, payload).trim().toLowerCase()),
        );
        const labels = [...new Set([...target.labels, ...add.filter(Boolean)])].filter(
          (label) => !remove.has(label),
        );
        if (JSON.stringify(labels) === JSON.stringify(target.labels)) {
          return done(false, { labels });
        }
        if (apply) {
          await this.#store.updateTask(ref, { labels }, caller);
        }
        return done(true, { labels });
      }

      case 'add_applications': {
        const added = await this.#store.liveApplications(
          action.applications
            .map((name) => render(name, payload).trim().toLowerCase())
            .filter((name) => APP.test(name)),
        );
        const applications = [...new Set([...target.applications, ...added])];
        if (applications.length === target.applications.length) {
          return done(false, { applications });
        }
        if (apply) {
          await this.#store.updateTask(ref, { applications }, caller);
        }
        return done(true, { applications });
      }

      case 'link_pr': {
        const pr = payload.pr as { ref?: string; title?: string; url?: string } | undefined;
        if (!pr?.ref) {
          return done(false);
        }
        const present = (await this.#store.links(target.id)).some(
          (link) => link.kind === 'pr' && link.ref.toLowerCase() === pr.ref!.toLowerCase(),
        );
        if (present) {
          return done(false, { pr: pr.ref });
        }
        if (apply) {
          await this.#store.addLink(
            ref,
            { kind: 'pr', ref: pr.ref, title: pr.title || null, url: pr.url || null },
            caller,
          );
        }
        return done(true, { pr: pr.ref });
      }

      case 'link_commit': {
        const commit = payload.commit as
          { repository?: string; sha?: string; title?: string } | undefined;
        if (!commit?.repository || !commit.sha) {
          return done(false);
        }
        const linkRef = `${commit.repository}@${commit.sha}`;
        const present = (await this.#store.links(target.id)).some(
          (link) => link.kind === 'commit' && link.ref.toLowerCase() === linkRef.toLowerCase(),
        );
        if (present) {
          return done(false, { commit: linkRef });
        }
        if (apply) {
          await this.#store.addLink(
            ref,
            { kind: 'commit', ref: linkRef, title: commit.title ?? null },
            caller,
          );
        }
        return done(true, { commit: linkRef });
      }
    }
  }

  async #limited(automationId: string, taskId: string): Promise<boolean> {
    const [row] = await this.#db
      .select({ count: count() })
      .from(automationRuns)
      .where(
        and(
          eq(automationRuns.automationId, automationId),
          eq(automationRuns.status, 'applied'),
          gte(automationRuns.createdAt, new Date(Date.now() - RATE_WINDOW_MS)),
          sql`${automationRuns.taskIds} @> array[${taskId}]::uuid[]`,
        ),
      );
    return (row?.count ?? 0) >= RATE_LIMIT;
  }

  async #record(automationId: string, eventId: number, result: RunResult): Promise<void> {
    await this.#db.insert(automationRuns).values({
      automationId,
      eventId,
      status: result.status,
      taskIds: result.taskIds,
      actions: result.actions,
      error: result.error ?? null,
    });
    await this.#db
      .update(automations)
      .set({ lastRunAt: new Date() })
      .where(eq(automations.id, automationId));
  }

  async #recordLive(payload: Record<string, unknown>): Promise<void> {
    const app = String(payload.app ?? '');
    const revisions = Array.isArray(payload.revisions) ? (payload.revisions as Head[]) : [];
    if (!APP.test(app) || !revisions.length) {
      return;
    }

    await this.#setState(`app:${app}`, revisions);
    for (const view of await this.#store.openForApplication(app)) {
      await this.#checkLive(view.id);
    }
  }

  async #checkLive(taskId: string): Promise<void> {
    const view = await this.#store.taskById(taskId);
    if (!view || ['done', 'cancelled'].includes(view.status) || !view.applications.length) {
      return;
    }

    const commits = (await this.#store.links(view.id)).flatMap((link) => {
      if (link.role !== 'work') {
        return [];
      }
      const target = forgejoTarget(link);
      return target?.kind === 'commit' ? [{ repository: target.repo, sha: target.value }] : [];
    });
    if (!commits.length) {
      return;
    }

    const states = await this.#db
      .select()
      .from(automationState)
      .where(
        inArray(
          automationState.key,
          view.applications.map((name) => `app:${name}`),
        ),
      );
    if (states.length < view.applications.length) {
      return;
    }

    const heads = new Map(states.map((state) => [state.key.slice(4), state.value as Head[]]));
    let checked = 0;
    for (const commit of commits) {
      for (const appHeads of heads.values()) {
        for (const head of appHeads.filter((entry) => entry.repository === commit.repository)) {
          if (!(await this.#ancestry.contains(commit.repository, head.sha, commit.sha))) {
            return;
          }
          checked += 1;
        }
      }
    }
    if (!checked) {
      return;
    }

    const snapshot = await this.#snapshot(view);
    const commitURL = this.#commitURL;
    const described = [...heads.values()].flat().map((head) => {
      const label = `${head.repository}@${head.sha.slice(0, 8)}`;
      return commitURL ? `[${label}](${commitURL(head.repository, head.sha)})` : label;
    });
    const shas = commits.map((commit) => `${commit.repository}@${commit.sha}`).sort();
    await this.ingest([
      {
        trigger: 'task.live',
        dedupeKey: `task-live:${view.id}:${view.status}:${shas.join(',')}`,
        summary: `${snapshot.ref}: linked commits deployed in ${[...heads.keys()].join(', ')}`,
        payload: {
          task: snapshot,
          app: [...heads.keys()].join(', '),
          heads: [...new Set(described)],
          revisions: [...heads.values()].flat(),
        },
      },
    ]);
  }

  async #prune(): Promise<void> {
    if (Date.now() - this.#prunedAt < PRUNE_EVERY_MS) {
      return;
    }

    this.#prunedAt = Date.now();
    await this.#db
      .delete(automationEvents)
      .where(
        lte(
          automationEvents.receivedAt,
          new Date(Date.now() - this.#pruneAfterDays * 24 * 60 * 60_000),
        ),
      );
  }

  async #setState(key: string, value: unknown): Promise<void> {
    await this.#db
      .insert(automationState)
      .values({ key, value })
      .onConflictDoUpdate({ target: automationState.key, set: { value, updatedAt: new Date() } });
  }

  async #boardKey(boardId: string): Promise<string> {
    const [row] = await this.#db
      .select({ key: boards.key })
      .from(boards)
      .where(eq(boards.id, boardId));
    return row?.key ?? '';
  }
}
