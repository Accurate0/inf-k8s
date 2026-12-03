import { Archive, ArchiveRestore, Plus, Save, Trash2, X } from 'lucide-react';
import { useCallback, useState } from 'react';
import { graphql, useLazyLoadQuery } from 'react-relay';
import { useNavigate, useParams } from 'react-router';
import { Action } from '@/components/Action';
import { Button, Card, Empty, Tag } from '@/components/ui';
import { useAction } from '@/lib/action';
import { cn } from '@/lib/cn';
import { toast } from '@/lib/toast';
import type { FlagPageArchiveMutation } from './__generated__/FlagPageArchiveMutation.graphql';
import type { FlagPageDeleteMutation } from './__generated__/FlagPageDeleteMutation.graphql';
import type { FlagPageDeleteVariantMutation } from './__generated__/FlagPageDeleteVariantMutation.graphql';
import type { FlagPageQuery } from './__generated__/FlagPageQuery.graphql';
import type { FlagPageUpsertVariantMutation } from './__generated__/FlagPageUpsertVariantMutation.graphql';
import { FlagsHeader } from './FlagsPage';
import { DefaultSelect, TargetingSwitch } from './FlagsTab';
import { ChangesTable } from './FlagHistoryTab';
import { RulesEditor } from './RulesEditor';
import { parseValue, TYPE_LABEL, useFlagChanges, valueText } from './flag';
import { inputClass, NoAccess, ValueInput } from './flags';

const upsertVariant = graphql`
  mutation FlagPageUpsertVariantMutation($flagKey: String!, $variant: FeatureFlagsVariantInput!) {
    featureFlagsUpsertVariant(flagKey: $flagKey, variant: $variant) {
      ...flag_fields
    }
  }
`;

const deleteVariant = graphql`
  mutation FlagPageDeleteVariantMutation($flagKey: String!, $variantKey: String!) {
    featureFlagsDeleteVariant(flagKey: $flagKey, variantKey: $variantKey) {
      ...flag_fields
    }
  }
`;

const archiveFlag = graphql`
  mutation FlagPageArchiveMutation($key: String!, $archived: Boolean!) {
    featureFlagsArchiveFlag(key: $key, archived: $archived) {
      ...flag_fields
    }
  }
`;

const deleteFlag = graphql`
  mutation FlagPageDeleteMutation($key: String!) {
    featureFlagsDeleteFlag(key: $key)
  }
`;

export function FlagPage() {
  const { key = '' } = useParams();
  const navigate = useNavigate();
  const [bump, setBump] = useState(0);
  const refresh = useCallback(() => setBump((n) => n + 1), []);
  useFlagChanges(refresh);

  const data = useLazyLoadQuery<FlagPageQuery>(
    graphql`
      query FlagPageQuery($key: String!) {
        featureFlag(key: $key) {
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
            segmentKey
            variantKey
            bucketSalt
            distributions {
              variantKey
              weight
            }
            groups {
              constraints {
                attribute
                operator
                values
              }
            }
          }
          history(limit: 50) {
            id
            version
            actor
            action
            targetKind
            targetKey
            detail
            createdAt
          }
        }
        featureFlagsSegments {
          key
          name
        }
      }
    `,
    { key },
    { fetchKey: bump, fetchPolicy: 'store-and-network' },
  );

  const flag = data.featureFlag;
  if (!flag) {
    return <NoAccess />;
  }

  return (
    <div>
      <FlagsHeader
        crumb={flag.key}
        title={
          <span className="flex items-center gap-2">
            <span className="font-mono">{flag.key}</span>
            <Tag>{TYPE_LABEL[flag.valueType] ?? flag.valueType}</Tag>
            {flag.archived ? <Tag>archived</Tag> : null}
          </span>
        }
        actions={
          <>
            <Action<FlagPageArchiveMutation>
              mutation={archiveFlag}
              variables={{ key: flag.key, archived: !flag.archived }}
              scope="feature-flags:flag:write"
              done={flag.archived ? `Restored ${flag.key}` : `Archived ${flag.key}`}
            >
              {flag.archived ? (
                <ArchiveRestore className="size-4" />
              ) : (
                <Archive className="size-4" />
              )}
              {flag.archived ? 'Restore' : 'Archive'}
            </Action>
            <Action<FlagPageDeleteMutation>
              mutation={deleteFlag}
              variables={{ key: flag.key }}
              scope="feature-flags:flag:write"
              done={`Deleted ${flag.key}`}
              confirm={`Delete ${flag.key} for good? Clients fall back to their code defaults.`}
              variant="danger"
              onDone={() => void navigate('/flags')}
            >
              <Trash2 className="size-4" />
              Delete
            </Action>
          </>
        }
      />
      <div className="mx-auto max-w-[1600px] space-y-4 p-6">
        <Card>
          <dl className="flex flex-wrap gap-x-10 gap-y-3 p-4 text-sm">
            <div>
              <dt className="mb-1 text-xs text-muted">Targeting</dt>
              <dd>
                <TargetingSwitch flagKey={flag.key} enabled={flag.enabled} />
              </dd>
            </div>
            <div>
              <dt className="mb-1 text-xs text-muted">Default variant</dt>
              <dd>
                <DefaultSelect
                  flagKey={flag.key}
                  enabled={flag.enabled}
                  current={flag.defaultVariantKey}
                  variants={flag.variants}
                />
              </dd>
            </div>
            <p className="max-w-xl self-center text-xs text-muted">
              With targeting on, rules are tried in order and the first match decides. With it off,
              or when nothing matches, the default variant serves.
            </p>
          </dl>
        </Card>
        <Variants
          flagKey={flag.key}
          type={flag.valueType}
          fallback={flag.defaultVariantKey}
          variants={flag.variants}
        />
        <RulesEditor
          key={JSON.stringify(flag.rules)}
          flagKey={flag.key}
          rules={flag.rules}
          variants={flag.variants.map((v) => v.key)}
          segments={data.featureFlagsSegments ?? []}
        />
        <Card title="History">
          {flag.history.length === 0 ? (
            <Empty>No changes recorded.</Empty>
          ) : (
            <ChangesTable changes={flag.history} />
          )}
        </Card>
      </div>
    </div>
  );
}

function Variants({
  flagKey,
  type,
  fallback,
  variants,
}: {
  flagKey: string;
  type: string;
  fallback: string;
  variants: readonly { readonly key: string; readonly value: unknown }[];
}) {
  const [adding, setAdding] = useState(false);

  return (
    <Card
      title="Variants"
      actions={
        <Button variant="ghost" onClick={() => setAdding((a) => !a)}>
          {adding ? <X className="size-4" /> : <Plus className="size-4" />}
          {adding ? 'Cancel' : 'Variant'}
        </Button>
      }
    >
      <div className="divide-y divide-line">
        {variants.map((v) => (
          <VariantRow
            key={`${v.key}:${JSON.stringify(v.value)}`}
            flagKey={flagKey}
            type={type}
            variantKey={v.key}
            value={v.value}
            isDefault={v.key === fallback}
          />
        ))}
        {adding ? (
          <VariantRow flagKey={flagKey} type={type} onDone={() => setAdding(false)} />
        ) : null}
      </div>
    </Card>
  );
}

function VariantRow({
  flagKey,
  type,
  variantKey,
  value,
  isDefault,
  onDone,
}: {
  flagKey: string;
  type: string;
  variantKey?: string;
  value?: unknown;
  isDefault?: boolean;
  onDone?: () => void;
}) {
  const fresh = variantKey === undefined;
  const initial = fresh
    ? type === 'BOOLEAN'
      ? 'true'
      : type === 'OBJECT'
        ? '{}'
        : ''
    : valueText(type, value);
  const [name, setName] = useState(variantKey ?? '');
  const [text, setText] = useState(initial);
  const save = useAction<FlagPageUpsertVariantMutation>(upsertVariant, 'feature-flags:flag:write');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();

    let parsed;
    try {
      parsed = parseValue(type, text);
    } catch (error) {
      toast('error', error instanceof Error ? error.message : String(error));
      return;
    }

    save.run(
      { flagKey, variant: { key: name.trim(), value: parsed } },
      `Saved variant ${name.trim()}`,
      onDone,
    );
  };

  return (
    <form onSubmit={submit} className="flex items-start gap-3 px-4 py-2.5">
      {fresh ? (
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="variant"
          required
          autoFocus
          className={cn(inputClass, 'w-48 font-mono')}
        />
      ) : (
        <div className="flex w-48 items-center gap-2 pt-1.5">
          <span className="truncate font-mono text-sm">{variantKey}</span>
          {isDefault ? <Tag>default</Tag> : null}
        </div>
      )}
      <ValueInput type={type} value={text} onChange={setText} className="flex-1" />
      <Button
        type="submit"
        variant={fresh ? 'primary' : 'ghost'}
        busy={save.busy}
        disabled={!save.allowed || (!fresh && text === initial)}
        title={save.denied ?? 'Save'}
      >
        <Save className="size-3.5" />
        {fresh ? 'Add' : null}
      </Button>
      {fresh || isDefault ? (
        <span className="w-8" />
      ) : (
        <Action<FlagPageDeleteVariantMutation>
          mutation={deleteVariant}
          variables={{ flagKey, variantKey: variantKey }}
          scope="feature-flags:flag:write"
          done={`Removed variant ${variantKey}`}
          confirm={`Remove variant ${variantKey}? Rules serving it must be changed first.`}
          variant="ghost"
        >
          <Trash2 className="size-3.5" />
        </Action>
      )}
    </form>
  );
}
