import { Plus, Search, X } from 'lucide-react';
import { useCallback, useState } from 'react';
import { graphql, useLazyLoadQuery } from 'react-relay';
import { Link, useNavigate } from 'react-router';
import { Button, Card, Empty, Tag } from '@/components/ui';
import { useAction } from '@/lib/action';
import { cn } from '@/lib/cn';
import { toast } from '@/lib/toast';
import { Table, Td, Th } from '../infra/parts';
import type { FlagsTabCreateMutation } from './__generated__/FlagsTabCreateMutation.graphql';
import type { FlagsTabQuery } from './__generated__/FlagsTabQuery.graphql';
import type { flagToggleMutation } from './__generated__/flagToggleMutation.graphql';
import type { flagUpdateMutation } from './__generated__/flagUpdateMutation.graphql';
import {
  parseValue,
  show,
  toggleFlag,
  TYPE_LABEL,
  updateFlag,
  useFlagChanges,
  VALUE_TYPES,
  type ValueType,
} from './flag';
import { inputClass, NoAccess, ValueInput } from './flags';

const createFlag = graphql`
  mutation FlagsTabCreateMutation($input: FeatureFlagsCreateFlagInput!) {
    featureFlagsCreateFlag(input: $input) {
      ...flag_fields
    }
  }
`;

export function FlagsTab() {
  const [archived, setArchived] = useState(false);
  const [filter, setFilter] = useState('');
  const [creating, setCreating] = useState(false);
  const [bump, setBump] = useState(0);
  const refresh = useCallback(() => setBump((n) => n + 1), []);
  useFlagChanges(refresh);

  const data = useLazyLoadQuery<FlagsTabQuery>(
    graphql`
      query FlagsTabQuery($archived: Boolean!) {
        featureFlags(includeArchived: $archived) {
          id
          key
          valueType
          enabled
          archived
          defaultVariantKey
          variants {
            key
            value
          }
          rules {
            rank
          }
        }
      }
    `,
    { archived },
    { fetchKey: bump, fetchPolicy: 'store-and-network' },
  );

  if (!data.featureFlags) {
    return <NoAccess />;
  }

  const flags = data.featureFlags.filter((f) => f.key.includes(filter.trim()));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex h-8 w-72 items-center gap-2 rounded-md border border-line bg-panel px-2.5 text-sm">
          <Search className="size-4 text-muted" />
          <input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter flags"
            className="flex-1 bg-transparent font-mono text-xs outline-none placeholder:font-sans placeholder:text-muted"
          />
        </label>
        <label className="flex items-center gap-1.5 text-xs text-muted">
          <input
            type="checkbox"
            checked={archived}
            onChange={(e) => setArchived(e.target.checked)}
          />
          archived
        </label>
        <span className="text-xs text-muted">live</span>
        <Button variant="primary" className="ml-auto" onClick={() => setCreating((c) => !c)}>
          {creating ? <X className="size-4" /> : <Plus className="size-4" />}
          {creating ? 'Cancel' : 'New flag'}
        </Button>
      </div>
      {creating ? <CreateFlag onDone={() => setCreating(false)} /> : null}
      <Card>
        {flags.length === 0 ? (
          <Empty>No flags{filter ? ' match' : ''}.</Empty>
        ) : (
          <Table
            head={
              <>
                <Th>Flag</Th>
                <Th>Type</Th>
                <Th>Targeting</Th>
                <Th>Default</Th>
                <Th className="text-right">Variants</Th>
                <Th className="text-right">Rules</Th>
              </>
            }
          >
            {flags.map((flag) => (
              <tr key={flag.id} className={cn(flag.archived && 'opacity-60')}>
                <Td>
                  <Link
                    to={`/flags/${encodeURIComponent(flag.key)}`}
                    className="font-mono text-accent hover:underline"
                  >
                    {flag.key}
                  </Link>
                  {flag.archived ? <Tag className="ml-2">archived</Tag> : null}
                </Td>
                <Td>
                  <Tag>{TYPE_LABEL[flag.valueType] ?? flag.valueType}</Tag>
                </Td>
                <Td>
                  <TargetingSwitch flagKey={flag.key} enabled={flag.enabled} />
                </Td>
                <Td>
                  <DefaultSelect
                    flagKey={flag.key}
                    enabled={flag.enabled}
                    current={flag.defaultVariantKey}
                    variants={flag.variants}
                  />
                </Td>
                <Td className="text-right tabular-nums">{flag.variants.length}</Td>
                <Td className="text-right tabular-nums">{flag.rules.length}</Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </div>
  );
}

export function TargetingSwitch({ flagKey, enabled }: { flagKey: string; enabled: boolean }) {
  const { run, busy, allowed, denied } = useAction<flagToggleMutation>(
    toggleFlag,
    'feature-flags:flag:write',
  );

  return (
    <button
      type="button"
      role="switch"
      aria-checked={enabled}
      disabled={!allowed || busy}
      title={denied ?? (enabled ? 'Rules apply' : 'Rules are skipped; the default always serves')}
      onClick={() =>
        run({ key: flagKey, enabled: !enabled }, `${flagKey}: targeting ${enabled ? 'off' : 'on'}`)
      }
      className="inline-flex items-center gap-2 text-xs disabled:cursor-not-allowed disabled:opacity-60"
    >
      <span
        className={cn(
          'relative inline-flex h-5 w-9 items-center rounded-full transition-colors',
          enabled ? 'bg-ok' : 'bg-idle/50',
        )}
      >
        <span
          className={cn(
            'inline-block size-4 rounded-full bg-white shadow transition-transform',
            enabled ? 'translate-x-4.5' : 'translate-x-0.5',
          )}
        />
      </span>
      {enabled ? 'on' : 'off'}
    </button>
  );
}

export function DefaultSelect({
  flagKey,
  enabled,
  current,
  variants,
}: {
  flagKey: string;
  enabled: boolean;
  current: string;
  variants: readonly { readonly key: string; readonly value: unknown }[];
}) {
  const { run, busy, allowed, denied } = useAction<flagUpdateMutation>(
    updateFlag,
    'feature-flags:flag:write',
  );

  return (
    <select
      value={current}
      disabled={!allowed || busy}
      title={denied}
      onChange={(e) =>
        run(
          { key: flagKey, enabled, defaultVariantKey: e.target.value },
          `${flagKey} now serves ${e.target.value} by default`,
        )
      }
      className={cn(inputClass, 'max-w-64 font-mono text-xs')}
    >
      {variants.map((v) => (
        <option key={v.key} value={v.key}>
          {v.key} = {show(v.value)}
        </option>
      ))}
    </select>
  );
}

type Draft = { key: string; text: string };

const STARTER: Record<ValueType, Draft[]> = {
  BOOLEAN: [
    { key: 'on', text: 'true' },
    { key: 'off', text: 'false' },
  ],
  STRING: [{ key: 'default', text: '' }],
  INTEGER: [{ key: 'default', text: '0' }],
  FLOAT: [{ key: 'default', text: '0' }],
  OBJECT: [{ key: 'default', text: '{}' }],
};

function CreateFlag({ onDone }: { onDone: () => void }) {
  const navigate = useNavigate();
  const [key, setKey] = useState('');
  const [type, setType] = useState<ValueType>('BOOLEAN');
  const [variants, setVariants] = useState<Draft[]>(STARTER.BOOLEAN);
  const [fallback, setFallback] = useState('off');
  const { run, busy, allowed, denied } = useAction<FlagsTabCreateMutation>(
    createFlag,
    'feature-flags:flag:write',
  );

  const changeType = (next: ValueType) => {
    setType(next);
    setVariants(STARTER[next]);
    setFallback(STARTER[next].at(-1)?.key ?? '');
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();

    let parsed;
    try {
      parsed = variants.map((v) => ({ key: v.key.trim(), value: parseValue(type, v.text) }));
    } catch (error) {
      toast('error', error instanceof Error ? error.message : String(error));
      return;
    }

    run(
      {
        input: {
          key: key.trim(),
          valueType: type,
          enabled: true,
          defaultVariantKey: fallback,
          variants: parsed,
        },
      },
      `Created ${key.trim()}`,
      () => {
        onDone();
        void navigate(`/flags/${encodeURIComponent(key.trim())}`);
      },
    );
  };

  return (
    <Card title="New flag">
      <form onSubmit={submit} className="space-y-4 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <input
            value={key}
            onChange={(e) => setKey(e.target.value)}
            placeholder="app-name-feature"
            required
            pattern="[a-z0-9][a-z0-9._-]*"
            title="lowercase letters, digits, dots, dashes and underscores"
            className={cn(inputClass, 'w-80 font-mono')}
          />
          <select
            value={type}
            onChange={(e) => changeType(e.target.value as ValueType)}
            className={inputClass}
          >
            {VALUE_TYPES.map((t) => (
              <option key={t} value={t}>
                {TYPE_LABEL[t]}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <p className="text-xs text-muted">Variants; the selected one serves by default.</p>
          {variants.map((v, index) => (
            <div key={index} className="flex items-start gap-2">
              <input
                type="radio"
                name="default"
                checked={fallback === v.key}
                onChange={() => setFallback(v.key)}
                className="mt-2.5"
              />
              <input
                value={v.key}
                onChange={(e) => {
                  const next = e.target.value;
                  if (fallback === v.key) {
                    setFallback(next);
                  }
                  setVariants(variants.map((d, i) => (i === index ? { ...d, key: next } : d)));
                }}
                placeholder="variant"
                required
                className={cn(inputClass, 'w-40 font-mono')}
              />
              <ValueInput
                type={type}
                value={v.text}
                onChange={(text) =>
                  setVariants(variants.map((d, i) => (i === index ? { ...d, text } : d)))
                }
                className="flex-1"
              />
              <button
                type="button"
                disabled={variants.length === 1}
                onClick={() => setVariants(variants.filter((_, i) => i !== index))}
                className="mt-1.5 rounded p-1 text-muted hover:bg-subtle hover:text-fg disabled:opacity-30"
              >
                <X className="size-3.5" />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              setVariants([...variants, { key: '', text: type === 'BOOLEAN' ? 'true' : '' }])
            }
            className="inline-flex items-center gap-1 text-xs text-accent hover:underline"
          >
            <Plus className="size-3" />
            variant
          </button>
        </div>
        <Button type="submit" variant="primary" busy={busy} disabled={!allowed} title={denied}>
          Create flag
        </Button>
      </form>
    </Card>
  );
}
