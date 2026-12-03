import { Play } from 'lucide-react';
import { Suspense, useState } from 'react';
import { graphql, useLazyLoadQuery } from 'react-relay';
import { Link } from 'react-router';
import { Button, Card, Empty, Pill, Spinner, Tag } from '@/components/ui';
import { cn } from '@/lib/cn';
import type { Health } from '@/lib/status';
import { Table, Td, Th } from '../infra/parts';
import type { EvaluateTabQuery } from './__generated__/EvaluateTabQuery.graphql';
import { show } from './flag';
import { inputClass, NoAccess } from './flags';

type Context = { targetingKey: string; attributes: Record<string, unknown> };

const REASON_HEALTH: Record<string, Health> = {
  TARGETING_MATCH: 'ready',
  SPLIT: 'ready',
  DEFAULT: 'unknown',
  STATIC: 'unknown',
  DISABLED: 'suspended',
  ERROR: 'degraded',
};

export function EvaluateTab() {
  const [targetingKey, setTargetingKey] = useState('');
  const [attributes, setAttributes] = useState('{\n  \n}');
  const [error, setError] = useState<string | null>(null);
  const [context, setContext] = useState<Context | null>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const parsed: unknown = attributes.trim() ? JSON.parse(attributes) : {};
      if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
        throw new Error('attributes must be a JSON object');
      }

      setError(null);
      setContext({
        targetingKey: targetingKey.trim(),
        attributes: parsed as Record<string, unknown>,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[24rem_1fr]">
      <Card title="Context">
        <form onSubmit={submit} className="space-y-3 p-4">
          <label className="block space-y-1">
            <span className="text-xs text-muted">Targeting key, used for split bucketing</span>
            <input
              value={targetingKey}
              onChange={(e) => setTargetingKey(e.target.value)}
              placeholder="user id, device id…"
              required
              className={cn(inputClass, 'w-full font-mono')}
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs text-muted">Attributes as a JSON object</span>
            <textarea
              value={attributes}
              onChange={(e) => setAttributes(e.target.value)}
              rows={8}
              spellCheck={false}
              className="w-full rounded-md border border-line bg-panel p-2 font-mono text-xs outline-none focus:border-accent"
            />
          </label>
          {error ? <p className="text-xs text-bad">{error}</p> : null}
          <Button type="submit" variant="primary">
            <Play className="size-4" />
            Evaluate
          </Button>
        </form>
      </Card>
      <Card title="What a client would get">
        {context ? (
          <Suspense fallback={<Spinner />}>
            <Results context={context} />
          </Suspense>
        ) : (
          <Empty>Evaluate a context to see every flag's value for it.</Empty>
        )}
      </Card>
    </div>
  );
}

function Results({ context }: { context: Context }) {
  const data = useLazyLoadQuery<EvaluateTabQuery>(
    graphql`
      query EvaluateTabQuery($context: FeatureFlagsContextInput!) {
        featureFlagsEvaluateAll(context: $context) {
          flagKey
          value
          variant
          reason
          errorCode
          errorMessage
        }
      }
    `,
    { context },
    { fetchPolicy: 'network-only' },
  );

  if (!data.featureFlagsEvaluateAll) {
    return <NoAccess />;
  }

  return (
    <Table
      head={
        <>
          <Th>Flag</Th>
          <Th>Variant</Th>
          <Th>Value</Th>
          <Th>Reason</Th>
        </>
      }
    >
      {data.featureFlagsEvaluateAll.map((r) => (
        <tr key={r.flagKey}>
          <Td>
            <Link
              to={`/flags/${encodeURIComponent(r.flagKey)}`}
              className="font-mono text-accent hover:underline"
            >
              {r.flagKey}
            </Link>
          </Td>
          <Td>{r.variant ? <Tag>{r.variant}</Tag> : '—'}</Td>
          <Td className="max-w-md truncate font-mono text-xs" title={show(r.value)}>
            {show(r.value)}
          </Td>
          <Td>
            <Pill health={REASON_HEALTH[r.reason] ?? 'unknown'}>
              {r.reason.toLowerCase().replace(/_/g, ' ')}
            </Pill>
            {r.errorMessage ? (
              <div className="mt-1 text-xs text-bad">
                {r.errorCode}: {r.errorMessage}
              </div>
            ) : null}
          </Td>
        </tr>
      ))}
    </Table>
  );
}
