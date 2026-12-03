import { Pencil, Plus, Save, Trash2, X } from 'lucide-react';
import { useCallback, useState } from 'react';
import { graphql, useLazyLoadQuery } from 'react-relay';
import { Action } from '@/components/Action';
import { Button, Card, Empty } from '@/components/ui';
import { useAction } from '@/lib/action';
import { cn } from '@/lib/cn';
import type { SegmentsTabCreateMutation } from './__generated__/SegmentsTabCreateMutation.graphql';
import type { SegmentsTabDeleteMutation } from './__generated__/SegmentsTabDeleteMutation.graphql';
import type { SegmentsTabQuery } from './__generated__/SegmentsTabQuery.graphql';
import type { SegmentsTabUpdateMutation } from './__generated__/SegmentsTabUpdateMutation.graphql';
import { type Constraint, constraintText, type Operator, useFlagChanges } from './flag';
import { ConstraintsEditor, inputClass, NoAccess } from './flags';

const createSegment = graphql`
  mutation SegmentsTabCreateMutation($input: FeatureFlagsSegmentInput!) {
    featureFlagsCreateSegment(input: $input) {
      ...flag_segment
    }
  }
`;

const updateSegment = graphql`
  mutation SegmentsTabUpdateMutation($input: FeatureFlagsSegmentInput!) {
    featureFlagsUpdateSegment(input: $input) {
      ...flag_segment
    }
  }
`;

const deleteSegment = graphql`
  mutation SegmentsTabDeleteMutation($key: String!) {
    featureFlagsDeleteSegment(key: $key)
  }
`;

type Segment = {
  readonly id: string;
  readonly key: string;
  readonly name: string;
  readonly constraints: readonly {
    readonly attribute: string;
    readonly operator: string;
    readonly values: readonly unknown[];
  }[];
};

export function SegmentsTab() {
  const [bump, setBump] = useState(0);
  const refresh = useCallback(() => setBump((n) => n + 1), []);
  const [editing, setEditing] = useState<string | null>(null);
  useFlagChanges(refresh);

  const data = useLazyLoadQuery<SegmentsTabQuery>(
    graphql`
      query SegmentsTabQuery {
        featureFlagsSegments {
          id
          key
          name
          constraints {
            attribute
            operator
            values
          }
        }
      }
    `,
    {},
    { fetchKey: bump, fetchPolicy: 'store-and-network' },
  );

  if (!data.featureFlagsSegments) {
    return <NoAccess />;
  }

  const segments = data.featureFlagsSegments;

  return (
    <div className="space-y-4">
      <div className="flex items-center">
        <p className="text-muted">
          A segment is a named set of constraints, all of which must match; rules can target it.
        </p>
        <Button
          variant="primary"
          className="ml-auto"
          onClick={() => setEditing(editing === '' ? null : '')}
        >
          {editing === '' ? <X className="size-4" /> : <Plus className="size-4" />}
          {editing === '' ? 'Cancel' : 'New segment'}
        </Button>
      </div>
      {editing === '' ? (
        <SegmentForm
          onDone={() => {
            setEditing(null);
            refresh();
          }}
        />
      ) : null}
      <Card>
        {segments.length === 0 ? (
          <Empty>No segments yet.</Empty>
        ) : (
          <div className="divide-y divide-line">
            {segments.map((segment) =>
              editing === segment.key ? (
                <SegmentForm key={segment.id} segment={segment} onDone={() => setEditing(null)} />
              ) : (
                <div key={segment.id} className="flex items-start gap-4 px-4 py-3">
                  <div className="min-w-48">
                    <div className="font-mono text-sm">{segment.key}</div>
                    <div className="text-xs text-muted">{segment.name}</div>
                  </div>
                  <ul className="flex-1 space-y-0.5 font-mono text-xs">
                    {segment.constraints.length ? (
                      segment.constraints.map((c, i) => <li key={i}>{constraintText(c)}</li>)
                    ) : (
                      <li className="text-muted">matches every context</li>
                    )}
                  </ul>
                  <Button variant="ghost" onClick={() => setEditing(segment.key)}>
                    <Pencil className="size-3.5" />
                  </Button>
                  <Action<SegmentsTabDeleteMutation>
                    mutation={deleteSegment}
                    variables={{ key: segment.key }}
                    scope="feature-flags:segment:write"
                    done={`Deleted segment ${segment.key}`}
                    confirm={`Delete segment ${segment.key}? Rules that target it must be changed first.`}
                    variant="ghost"
                    onDone={refresh}
                  >
                    <Trash2 className="size-3.5" />
                  </Action>
                </div>
              ),
            )}
          </div>
        )}
      </Card>
    </div>
  );
}

function SegmentForm({ segment, onDone }: { segment?: Segment; onDone: () => void }) {
  const [key, setKey] = useState(segment?.key ?? '');
  const [name, setName] = useState(segment?.name ?? '');
  const [constraints, setConstraints] = useState<Constraint[]>(
    segment?.constraints.map((c) => ({
      attribute: c.attribute,
      operator: c.operator as Operator,
      values: [...c.values],
    })) ?? [{ attribute: '', operator: 'EQ', values: [] }],
  );
  const create = useAction<SegmentsTabCreateMutation>(createSegment, 'feature-flags:segment:write');
  const update = useAction<SegmentsTabUpdateMutation>(updateSegment, 'feature-flags:segment:write');
  const action = segment ? update : create;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();

    action.run(
      {
        input: {
          key: key.trim(),
          name: name.trim() || key.trim(),
          constraints: constraints.map((c) => ({ ...c, attribute: c.attribute.trim() })),
        },
      },
      `Saved segment ${key.trim()}`,
      onDone,
    );
  };

  return (
    <form onSubmit={submit} className="space-y-3 bg-subtle/40 p-4">
      <div className="flex flex-wrap gap-2">
        <input
          value={key}
          onChange={(e) => setKey(e.target.value)}
          placeholder="key"
          required
          disabled={Boolean(segment)}
          className={cn(inputClass, 'w-48 font-mono disabled:opacity-60')}
        />
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="display name"
          className={cn(inputClass, 'w-64')}
        />
      </div>
      <ConstraintsEditor constraints={constraints} onChange={setConstraints} />
      <div className="flex gap-2">
        <Button
          type="submit"
          variant="primary"
          busy={action.busy}
          disabled={!action.allowed || constraints.some((c) => !c.attribute.trim())}
          title={action.denied}
        >
          <Save className="size-4" />
          Save segment
        </Button>
        <Button type="button" variant="ghost" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
