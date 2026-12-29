export const STATUSES = ['backlog', 'todo', 'in_progress', 'review', 'done', 'cancelled'] as const;
export const LINK_KINDS = ['repo', 'branch', 'commit', 'pr', 'run', 'url'] as const;

export type Status = (typeof STATUSES)[number];

export interface Assignee {
  kind: 'USER' | 'AGENT';
  name: string;
}

export class ParseError extends Error {}

export function parseStatus(value: string): Status {
  const status = value.trim().toLowerCase().replace(/[- ]/g, '_');
  const match = STATUSES.find((known) => known === status);
  if (!match) {
    throw new ParseError(`unknown status ${value}, expected one of ${STATUSES.join(', ')}`);
  }
  return match;
}

export function parseStatuses(value: string | undefined): Status[] | undefined {
  return value === undefined ? undefined : value.split(',').filter(Boolean).map(parseStatus);
}

// user:NAME, agent:NAME, a bare NAME as a user, or me for whoever is calling
export function parseAssignee(value: string): Assignee | 'me' {
  if (value === 'me') {
    return 'me';
  }

  const [kind, ...rest] = value.split(':');
  const name = rest.join(':');
  if (!rest.length) {
    return { kind: 'USER', name: value };
  }
  if ((kind !== 'user' && kind !== 'agent') || !name) {
    throw new ParseError(`invalid assignee ${value}, expected user:NAME, agent:NAME or me`);
  }
  return { kind: kind === 'user' ? 'USER' : 'AGENT', name };
}

export function parseLinkKind(value: string): string {
  const kind = value.toLowerCase();
  if (!(LINK_KINDS as readonly string[]).includes(kind)) {
    throw new ParseError(`unknown link kind ${value}, expected one of ${LINK_KINDS.join(', ')}`);
  }
  return kind.toUpperCase();
}

export const PRIORITIES = ['low', 'medium', 'high', 'critical'] as const;
export const TYPES = ['task', 'bug', 'story', 'epic'] as const;

export function parseType(value: string): string {
  const type = value.trim().toLowerCase();
  if (!(TYPES as readonly string[]).includes(type)) {
    throw new ParseError(`unknown type ${value}, expected one of ${TYPES.join(', ')}`);
  }
  return type.toUpperCase();
}

export function parseTypes(value: string | undefined): string[] | undefined {
  return value?.split(',').filter(Boolean).map(parseType);
}

// `none` clears an optional field on edit
export const cleared = <T>(
  value: string | undefined,
  parse: (value: string) => T,
): T | null | undefined =>
  value === undefined ? undefined : value.trim().toLowerCase() === 'none' ? null : parse(value);

export function parseDue(value: string): string {
  const due = value.trim();
  const date = new Date(`${due}T00:00:00Z`);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(due) ||
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== due
  ) {
    throw new ParseError(`invalid due date ${value}, expected YYYY-MM-DD`);
  }
  return due;
}

export function parseEstimate(value: string): number {
  const estimate = Number(value);
  if (!Number.isInteger(estimate) || estimate < 0) {
    throw new ParseError(`invalid estimate ${value}, expected whole story points`);
  }
  return estimate;
}

export function parsePriority(value: string | undefined): string | undefined {
  if (value === undefined) {
    return undefined;
  }
  const priority = value.trim().toLowerCase();
  const match = PRIORITIES.find((known) => known === priority || known.startsWith(priority));
  if (!priority || !match) {
    throw new ParseError(`unknown priority ${value}, expected one of ${PRIORITIES.join(', ')}`);
  }
  return match.toUpperCase();
}

// a bare sha says nothing about its repository, so commit links carry one when it is known
export function commitRef(ref: string, repo: string | undefined): string {
  return repo && /^[0-9a-f]{7,40}$/i.test(ref) ? `${repo}@${ref}` : ref;
}

// a url target keeps itself as the link's ref, trimmed to what reads well
export function linkTarget(target: string): { ref: string; url?: string } {
  if (!/^https?:\/\//.test(target)) {
    return { ref: target };
  }

  const url = new URL(target);
  const pull = /^\/([^/]+\/[^/]+)\/pulls\/(\d+)/.exec(url.pathname);
  if (pull) {
    return { ref: `${pull[1]}#${pull[2]}`, url: target };
  }
  const run = /^\/([^/]+\/[^/]+)\/actions\/runs\/(\d+)/.exec(url.pathname);
  if (run) {
    return { ref: `${run[1]}@${run[2]}`, url: target };
  }
  const commit = /^\/([^/]+\/[^/]+)\/commit\/([0-9a-f]{7,40})/.exec(url.pathname);
  if (commit) {
    return { ref: `${commit[1]}@${commit[2]!.slice(0, 12)}`, url: target };
  }
  return { ref: `${url.host}${url.pathname}`.replace(/\/$/, ''), url: target };
}

export const statusLabel = (status: string) => status.toLowerCase().replace('_', ' ');

export const assigneeLabel = (assignee: Assignee) =>
  assignee.kind === 'AGENT' ? `agent:${assignee.name}` : assignee.name;
