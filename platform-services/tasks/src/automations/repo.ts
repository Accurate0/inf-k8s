import { and, asc, count, desc, eq, inArray } from 'drizzle-orm';
import type { Db } from '../db.ts';
import { actorOf, type Caller, invalid, isUuid, notFound } from '../store.ts';
import {
  type Automation,
  type AutomationEvent,
  type AutomationRun,
  automationEvents,
  automationRuns,
  automations,
  boards,
} from '../tables.ts';
import { checkDefinition, slugify, type Trigger } from './rules.ts';

export interface AutomationInput {
  name?: string | null;
  enabled?: boolean | null;
  trigger?: string | null;
  key?: string | null;
  conditions?: unknown;
  actions?: unknown;
}

const MAX_PAGE = 100;

const isUnique = (error: unknown) =>
  (error as { code?: string; cause?: { code?: string } }).code === '23505' ||
  (error as { cause?: { code?: string } }).cause?.code === '23505';

function checkName(name: string | null | undefined): string {
  const trimmed = name?.trim() ?? '';
  if (!trimmed || trimmed.length > 100) {
    throw invalid('an automation name must be 1-100 characters');
  }
  if (!slugify(trimmed)) {
    throw invalid('an automation name needs a letter or digit');
  }
  return trimmed;
}

export class Automations {
  readonly #db: Db;
  readonly #changed: () => void;

  constructor(db: Db, changed: () => void = () => {}) {
    this.#db = db;
    this.#changed = changed;
  }

  async list(board: string): Promise<Automation[]> {
    return this.#db
      .select({ automation: automations })
      .from(automations)
      .innerJoin(boards, eq(boards.id, automations.boardId))
      .where(eq(boards.key, board.trim().toLowerCase()))
      .orderBy(asc(automations.createdAt), asc(automations.name))
      .then((rows) => rows.map((row) => row.automation));
  }

  async get(id: string): Promise<Automation | undefined> {
    if (!isUuid(id)) {
      return undefined;
    }

    const [row] = await this.#db.select().from(automations).where(eq(automations.id, id));
    return row;
  }

  async create(board: string, input: AutomationInput, caller: Caller): Promise<Automation> {
    const [target] = await this.#db
      .select({ id: boards.id })
      .from(boards)
      .where(eq(boards.key, board.trim().toLowerCase()));
    if (!target) {
      throw notFound(`board ${board}`);
    }

    const definition = checkDefinition({
      trigger: input.trigger,
      key: input.key,
      conditions: input.conditions,
      actions: input.actions,
    });

    const name = checkName(input.name);
    try {
      const [row] = await this.#db
        .insert(automations)
        .values({
          boardId: target.id,
          name,
          slug: slugify(name),
          enabled: input.enabled ?? true,
          ...definition,
          createdBy: actorOf(caller),
        })
        .returning();
      this.#changed();
      return row!;
    } catch (error) {
      if (isUnique(error)) {
        throw invalid(
          `an automation named ${name}, or with the id ${slugify(name)}, already exists on ${board}`,
        );
      }
      throw error;
    }
  }

  async update(id: string, input: AutomationInput): Promise<Automation> {
    const current = await this.get(id);
    if (!current) {
      throw notFound('automation');
    }

    const definition = checkDefinition({
      trigger: input.trigger ?? current.trigger,
      key: input.key === undefined ? current.key : input.key,
      conditions: input.conditions === undefined ? current.conditions : input.conditions,
      actions: input.actions === undefined ? current.actions : input.actions,
    });

    try {
      const [row] = await this.#db
        .update(automations)
        .set({
          ...(input.name !== undefined && input.name !== null
            ? { name: checkName(input.name) }
            : {}),
          ...(input.enabled !== undefined && input.enabled !== null
            ? { enabled: input.enabled }
            : {}),
          ...definition,
          updatedAt: new Date(),
        })
        .where(eq(automations.id, id))
        .returning();
      this.#changed();
      return row!;
    } catch (error) {
      if (isUnique(error)) {
        throw invalid(`an automation named ${input.name?.trim()} already exists on this board`);
      }
      throw error;
    }
  }

  async delete(id: string): Promise<boolean> {
    if (!isUuid(id)) {
      return false;
    }

    const removed = await this.#db
      .delete(automations)
      .where(eq(automations.id, id))
      .returning({ id: automations.id });
    this.#changed();
    return removed.length > 0;
  }

  runs(automationId: string, first: number): Promise<AutomationRun[]> {
    return this.#db
      .select()
      .from(automationRuns)
      .where(eq(automationRuns.automationId, automationId))
      .orderBy(desc(automationRuns.id))
      .limit(Math.min(Math.max(first, 1), MAX_PAGE));
  }

  async runCount(automationId: string): Promise<number> {
    const [row] = await this.#db
      .select({ count: count() })
      .from(automationRuns)
      .where(eq(automationRuns.automationId, automationId));
    return row?.count ?? 0;
  }

  events(trigger: Trigger | null | undefined, first: number): Promise<AutomationEvent[]> {
    return this.#db
      .select()
      .from(automationEvents)
      .where(trigger ? eq(automationEvents.trigger, trigger) : undefined)
      .orderBy(desc(automationEvents.id))
      .limit(Math.min(Math.max(first, 1), MAX_PAGE));
  }

  async event(id: number): Promise<AutomationEvent | undefined> {
    const [row] = await this.#db.select().from(automationEvents).where(eq(automationEvents.id, id));
    return row;
  }

  async eventsByIds(ids: number[]): Promise<Map<number, AutomationEvent>> {
    if (!ids.length) {
      return new Map();
    }

    const rows = await this.#db
      .select()
      .from(automationEvents)
      .where(and(inArray(automationEvents.id, ids)));
    return new Map(rows.map((row) => [row.id, row]));
  }
}
