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

export function parsePriority(value: string | undefined): number | undefined {
  if (value === undefined) {
    return undefined;
  }
  const priority = Number(value);
  if (!Number.isInteger(priority)) {
    throw new ParseError(`invalid priority ${value}, expected a whole number`);
  }
  return priority;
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
