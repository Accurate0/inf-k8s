import { and, asc, eq } from 'drizzle-orm';
import type { Db } from '../db.ts';
import type { Guard, NewTask, Store, TaskView, Verdict } from '../store.ts';
import { automations, type Status } from '../tables.ts';
import type { RunResult } from './engine.ts';
import type { Ancestry } from './forgejo.ts';
import { type LiveState, liveness } from './liveness.ts';
import { checkDefinition, type Definition, matches, render, TRANSITION } from './rules.ts';
import { refOf, snapshot } from './snapshot.ts';

interface Rule {
  name: string;
  definition: Definition;
}

interface Payload {
  payload: Record<string, unknown>;
  unreachable: boolean;
}

const TTL_MS = 5000;
const LIVE_FIELD = 'task.live';
const UNREACHABLE =
  ' (Forgejo could not be reached to check what is deployed; give an override reason if you are sure)';

const PASS: Verdict = { violations: [], assignMover: false };

const errorText = (error: unknown) => (error instanceof Error ? error.message : String(error));

const usesLive = (rules: Rule[]) =>
  rules.some((rule) =>
    rule.definition.conditions.rules.some((condition) => condition.field === LIVE_FIELD),
  );

export class Guards implements Guard {
  readonly #db: Db;
  readonly #store: Store;
  readonly #ancestry: Ancestry;
  readonly #ttlMs: number;
  readonly #cache = new Map<string, { at: number; rules: Promise<Rule[]> }>();

  constructor(db: Db, store: Store, ancestry: Ancestry, ttlMs = TTL_MS) {
    this.#db = db;
    this.#store = store;
    this.#ancestry = ancestry;
    this.#ttlMs = ttlMs;
  }

  invalidate(): void {
    this.#cache.clear();
  }

  async move(view: TaskView, to: Status, actor: string): Promise<Verdict> {
    const rules = await this.#rules(view.boardId);
    if (!rules.length) {
      return PASS;
    }

    const { payload, unreachable } = await this.#payload(view, to, actor, usesLive(rules));
    return this.#judge(rules, payload, unreachable);
  }

  async create(input: NewTask & { status: Status }, actor: string): Promise<Verdict> {
    const board = await this.#store.board(input.board.toLowerCase());
    if (!board) {
      return PASS;
    }

    const rules = await this.#rules(board.id);
    if (!rules.length) {
      return PASS;
    }

    const payload = {
      task: {
        ref: '',
        board: board.key,
        title: input.title,
        type: input.type.toUpperCase(),
        status: '',
        priority: input.priority.toUpperCase(),
        labels: input.labels,
        applications: input.applications,
        assignees: input.assignees.map((assignee) => assignee.name),
        parent: input.parent ?? '',
        assigneeCount: String(input.assignees.length),
        linkCount: '0',
        commentCount: '0',
        commitCount: '0',
        live: 'none',
      },
      actor,
      change: { from: '', to: input.status.toUpperCase() },
    };
    return this.#judge(rules, payload, false);
  }

  async dryRun(definition: Definition, view: TaskView, to: Status): Promise<RunResult> {
    const { payload, unreachable } = await this.#payload(
      view,
      to,
      'test',
      definition.conditions.rules.some((condition) => condition.field === LIVE_FIELD),
    );
    if (!matches(definition.conditions, payload)) {
      return { matched: false, status: 'skipped', taskIds: [view.id], actions: [] };
    }

    return {
      matched: true,
      status: 'applied',
      taskIds: [view.id],
      actions: definition.actions.map((action) => ({
        type: action.type,
        task: refOf(view),
        outcome: 'planned' as const,
        ...(action.type === 'require'
          ? { detail: { message: this.#message(action.message, payload, unreachable) } }
          : {}),
      })),
    };
  }

  async #payload(view: TaskView, to: Status, actor: string, needsLive: boolean): Promise<Payload> {
    const [task, links, comments] = await Promise.all([
      snapshot(this.#store, view),
      this.#store.links(view.id),
      this.#store.comments(view.id),
    ]);
    const work = links.filter((link) => link.role === 'work');

    let live: LiveState = 'none';
    const commitCount = work.filter((link) => link.kind === 'commit').length;
    let unreachable = false;
    if (needsLive) {
      try {
        const result = await liveness(this.#db, this.#store, this.#ancestry, view);
        live = result.state;
      } catch (error) {
        console.error(`guards: liveness of ${task.ref}: ${errorText(error)}`);
        live = 'pending';
        unreachable = true;
      }
    }

    return {
      payload: {
        task: {
          ...task,
          assigneeCount: String(view.assignees.length),
          linkCount: String(work.length),
          commentCount: String(comments.length),
          commitCount: String(commitCount),
          live,
        },
        actor,
        change: { from: view.status.toUpperCase(), to: to.toUpperCase() },
      },
      unreachable,
    };
  }

  #judge(rules: Rule[], payload: Record<string, unknown>, unreachable: boolean): Verdict {
    const verdict: Verdict = { violations: [], assignMover: false };
    for (const rule of rules) {
      if (!matches(rule.definition.conditions, payload)) {
        continue;
      }

      for (const action of rule.definition.actions) {
        if (action.type === 'require') {
          verdict.violations.push({
            rule: rule.name,
            message: this.#message(action.message, payload, unreachable),
          });
        } else if (action.type === 'assign_mover') {
          verdict.assignMover = true;
        }
      }
    }
    return verdict;
  }

  #message(template: string, payload: Record<string, unknown>, unreachable: boolean): string {
    const message = render(template, payload).trim();
    return unreachable ? `${message}${UNREACHABLE}` : message;
  }

  #rules(boardId: string): Promise<Rule[]> {
    const cached = this.#cache.get(boardId);
    if (cached && Date.now() - cached.at < this.#ttlMs) {
      return cached.rules;
    }

    const rules = this.#load(boardId);
    this.#cache.set(boardId, { at: Date.now(), rules });
    rules.catch(() => this.#cache.delete(boardId));
    return rules;
  }

  async #load(boardId: string): Promise<Rule[]> {
    const rows = await this.#db
      .select()
      .from(automations)
      .where(
        and(
          eq(automations.boardId, boardId),
          eq(automations.trigger, TRANSITION),
          eq(automations.enabled, true),
        ),
      )
      .orderBy(asc(automations.createdAt), asc(automations.name));

    return rows.flatMap((row) => {
      try {
        return [{ name: row.name, definition: checkDefinition(row) }];
      } catch (error) {
        console.error(`guards: rule ${row.name} is invalid: ${errorText(error)}`);
        return [];
      }
    });
  }
}
