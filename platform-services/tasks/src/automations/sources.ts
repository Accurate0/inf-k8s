import type { Trigger } from './rules.ts';

export interface IncomingEvent {
  trigger: Trigger;
  dedupeKey: string;
  summary: string;
  payload: Record<string, unknown>;
}

export interface Head {
  repository: string;
  sha: string;
}

const CONSOLE = 'https://ortzi.cloud';
const REF = /\b([a-z][a-z0-9]{0,15})-(\d{1,9})\b/gi;
const SHA = /^[0-9a-f]{7,40}$/i;
const REPO = /^[\w.-]+\/[\w.-]+$/;
const APP = /^[a-z0-9][a-z0-9-]{0,62}$/;

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const strings = (value: unknown): Record<string, string> =>
  isObject(value)
    ? Object.fromEntries(
        Object.entries(value).filter(
          (entry): entry is [string, string] => typeof entry[1] === 'string',
        ),
      )
    : {};

const str = (value: unknown) => (typeof value === 'string' ? value : '');

const PRIORITY: Record<string, string> = { critical: 'CRITICAL', warning: 'HIGH' };

export function alertmanagerEvents(body: unknown): IncomingEvent[] {
  const alerts = isObject(body) && Array.isArray(body.alerts) ? body.alerts : [];

  return alerts.filter(isObject).flatMap((alert) => {
    const status = str(alert.status) === 'resolved' ? 'resolved' : 'firing';
    const labels = strings(alert.labels);
    const fingerprint = str(alert.fingerprint);
    const startsAt = str(alert.startsAt);
    if (!fingerprint || !labels.alertname) {
      return [];
    }

    const app = labels.app || labels.namespace || '';
    const endsAt = status === 'resolved' ? str(alert.endsAt) : '';
    return [
      {
        trigger: `alert.${status}` as Trigger,
        dedupeKey: `alert:${fingerprint}:${status}:${startsAt}`,
        summary: `${labels.alertname}${app ? ` · ${app}` : ''} ${status}`,
        payload: {
          alert: {
            status,
            labels,
            annotations: strings(alert.annotations),
            app,
            priority: PRIORITY[labels.severity ?? ''] ?? 'MEDIUM',
            startsAt,
            endsAt,
            fingerprint,
            generatorURL: str(alert.generatorURL),
            consoleURL: app ? `${CONSOLE}/apps/${app}` : CONSOLE,
          },
        },
      },
    ];
  });
}

export function mentionedRefs(message: string): string[] {
  return [...new Set([...message.matchAll(REF)].map((match) => match[0].toLowerCase()))];
}

export function pushEvents(body: unknown): IncomingEvent[] {
  if (!isObject(body) || !isObject(body.repository)) {
    return [];
  }

  const repository = str(body.repository.full_name);
  const branch = str(body.ref).replace(/^refs\/heads\//, '');
  const defaultBranch = str(body.repository.default_branch) || 'main';
  if (!REPO.test(repository) || branch !== defaultBranch) {
    return [];
  }

  const commits = Array.isArray(body.commits) ? body.commits.filter(isObject) : [];
  return commits.flatMap((commit) => {
    const sha = str(commit.id);
    if (!SHA.test(sha)) {
      return [];
    }

    const message = str(commit.message);
    const title = message.split('\n')[0] ?? '';
    const author = isObject(commit.author)
      ? str(commit.author.name) || str(commit.author.username)
      : '';
    return [
      {
        trigger: 'commit.pushed' as const,
        dedupeKey: `commit:${repository}@${sha}`,
        summary: `${repository}@${sha.slice(0, 8)} ${title}`.slice(0, 300),
        payload: {
          commit: {
            repository,
            sha,
            short: sha.slice(0, 8),
            title,
            message,
            author,
            url: str(commit.url),
          },
          branch,
          refs: mentionedRefs(message),
        },
      },
    ];
  });
}

export function liveEvent(body: unknown): IncomingEvent | undefined {
  if (!isObject(body) || !APP.test(str(body.app)) || !Array.isArray(body.heads)) {
    return undefined;
  }

  const heads: Head[] = body.heads
    .filter(isObject)
    .map((head) => ({ repository: str(head.repository), sha: str(head.sha).toLowerCase() }))
    .filter((head) => REPO.test(head.repository) && SHA.test(head.sha))
    .sort((a, b) => `${a.repository}@${a.sha}`.localeCompare(`${b.repository}@${b.sha}`));
  if (!heads.length) {
    return undefined;
  }

  const app = str(body.app);
  const described = heads.map((head) => `${head.repository}@${head.sha.slice(0, 8)}`);
  return {
    trigger: 'app.live',
    dedupeKey: `app:${app}:${heads.map((head) => `${head.repository}@${head.sha}`).join(',')}`,
    summary: `${app} live at ${described.join(', ')}`,
    payload: { app, heads: described, revisions: heads },
  };
}
