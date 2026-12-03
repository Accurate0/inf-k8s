import { graphql, useLazyLoadQuery } from 'react-relay';
import { Card, Dot, Empty, External, Pill, Tag } from '@/components/ui';
import { absolute, ago, shortSha } from '@/lib/format';
import type { Health } from '@/lib/status';
import type { AppData } from '../AppPage';
import type { HistoryTabQuery } from './__generated__/HistoryTabQuery.graphql';

type Entry = {
  at: string;
  health: Health;
  title: React.ReactNode;
  detail: React.ReactNode;
};

const KIND_LABEL: Record<string, string> = {
  deploy: 'Image deployed',
  source: 'Source change',
  manifest: 'Manifest change',
};

// janitor keys flux events as `<name> (<result>)`
function parseKey(key: string): { subject: string; result?: string } {
  const match = /^(.*) \(([^)]+)\)$/.exec(key);
  return match ? { subject: match[1] ?? key, result: match[2] } : { subject: key };
}

const resultHealth = (result?: string): Health =>
  !result
    ? 'unknown'
    : /succeed|ready|complete/i.test(result)
      ? 'ready'
      : /fail|error|stalled/i.test(result)
        ? 'degraded'
        : 'progressing';

export function HistoryTab({ app }: { app: AppData }) {
  const data = useLazyLoadQuery<HistoryTabQuery>(
    graphql`
      query HistoryTabQuery($name: String!) {
        fluxApp(name: $name) {
          history(limit: 40) {
            sha
            title
            author
            committedAt
            url
            kind
            live
          }
          janitorEvaluations {
            timestamp
            eventKind
            eventKey
            matchedRules {
              name
              dryRun
            }
          }
        }
      }
    `,
    { name: app.name },
    { fetchPolicy: 'store-and-network' },
  );

  const history = data.fluxApp?.history ?? [];
  const pending = history.filter((change) => change.live === false);

  const commits: Entry[] = history
    .filter((change) => change.live !== false && change.committedAt)
    .map((change) => ({
      at: change.committedAt ?? '',
      health: change.kind === 'deploy' ? 'ready' : 'unknown',
      title: (
        <>
          <span className="font-medium">{KIND_LABEL[change.kind] ?? change.kind}</span>
          <span className="text-muted"> · {change.title}</span>
        </>
      ),
      detail: (
        <>
          <External href={change.url} className="font-mono">
            {shortSha(change.sha)}
          </External>
          {change.author ? <> · {change.author}</> : null}
        </>
      ),
    }));

  const syncs: Entry[] = (data.fluxApp?.janitorEvaluations ?? []).map((event) => {
    const { subject, result } = parseKey(event.eventKey);
    return {
      at: event.timestamp,
      health: resultHealth(result),
      title: (
        <>
          <span className="font-medium">Flux sync</span>
          {result ? <span className="text-muted"> · {result}</span> : null}
        </>
      ),
      detail: (
        <>
          <span className="font-mono">{subject}</span>
          {event.matchedRules.map((rule) => (
            <Tag key={rule.name} className="ml-1">
              {rule.name}
              {rule.dryRun ? ' (dry run)' : ''}
            </Tag>
          ))}
        </>
      ),
    };
  });

  const crashes: Entry[] = (app.workloads ?? []).flatMap((workload) =>
    (workload.pods ?? []).flatMap((pod) =>
      pod.containers.flatMap((container) =>
        container.lastTermination?.finishedAt
          ? [
              {
                at: container.lastTermination.finishedAt,
                health: 'degraded' as Health,
                title: (
                  <>
                    <span className="font-medium">Container exited</span>
                    <span className="text-muted">
                      {' '}
                      · {container.lastTermination.reason ?? 'unknown'}
                      {container.lastTermination.exitCode != null
                        ? ` (${container.lastTermination.exitCode})`
                        : ''}
                    </span>
                  </>
                ),
                detail: (
                  <span className="font-mono">
                    {pod.name} / {container.name} · {container.restarts} restart
                    {container.restarts === 1 ? '' : 's'}
                  </span>
                ),
              },
            ]
          : [],
      ),
    ),
  );

  const entries = [...commits, ...syncs, ...crashes].sort((a, b) => b.at.localeCompare(a.at));

  return (
    <div className="space-y-4">
      {pending.length ? (
        <Card
          title={
            <span className="flex items-center gap-2">
              Not live yet <Pill health="progressing">{pending.length}</Pill>
            </span>
          }
        >
          <ul className="divide-y divide-line">
            {pending.map((change) => (
              <li key={change.sha} className="flex flex-wrap items-center gap-2 px-4 py-2 text-sm">
                <Tag>{change.kind}</Tag>
                <span>{change.title}</span>
                <span className="text-xs text-muted">
                  <External href={change.url} className="font-mono">
                    {shortSha(change.sha)}
                  </External>{' '}
                  · {change.author ?? 'unknown'} ·{' '}
                  <span title={absolute(change.committedAt)}>{ago(change.committedAt)}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="border-t border-line px-4 py-2 text-xs text-muted">
            Committed to main after the revision Flux last applied; source changes go live once
            their image is built and deployed.
          </p>
        </Card>
      ) : null}
      {entries.length === 0 ? (
        <Empty>No history recorded yet.</Empty>
      ) : (
        <ol className="relative ml-2 border-l border-line">
          {entries.map((entry, i) => (
            <li key={i} className="mb-4 ml-5">
              <Dot
                health={entry.health}
                className="absolute -left-[5px] mt-1.5 animate-none ring-4 ring-bg"
              />
              <p className="text-sm">{entry.title}</p>
              <p className="text-xs text-muted">
                {entry.detail} · <span title={absolute(entry.at)}>{ago(entry.at)}</span>
              </p>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
