import { ArrowDown, ArrowUp, Plus, Save, Trash2, Undo2 } from 'lucide-react';
import { useState } from 'react';
import { graphql } from 'react-relay';
import { Button, Card, Empty } from '@/components/ui';
import { useAction } from '@/lib/action';
import { cn } from '@/lib/cn';
import type { RulesEditorSetMutation } from './__generated__/RulesEditorSetMutation.graphql';
import { type Constraint, type Operator } from './flag';
import { ConstraintsEditor, inputClass } from './flags';

const setRules = graphql`
  mutation RulesEditorSetMutation($flagKey: String!, $rules: [FeatureFlagsRuleInput!]!) {
    featureFlagsSetFlagRules(flagKey: $flagKey, rules: $rules) {
      ...flag_fields
    }
  }
`;

type LiveRule = {
  readonly segmentKey: string | null | undefined;
  readonly variantKey: string | null | undefined;
  readonly bucketSalt: string;
  readonly distributions: readonly { readonly variantKey: string; readonly weight: number }[];
  readonly groups: readonly {
    readonly constraints: readonly {
      readonly attribute: string;
      readonly operator: string;
      readonly values: readonly unknown[];
    }[];
  }[];
};

type Split = { variantKey: string; weight: number };

type Draft = {
  segmentKey: string;
  groups: Constraint[][];
  split: boolean;
  variantKey: string;
  distributions: Split[];
  bucketSalt: string;
};

const draftOf = (rule: LiveRule): Draft => ({
  segmentKey: rule.segmentKey ?? '',
  groups: rule.groups.map((group) =>
    group.constraints.map((c) => ({
      attribute: c.attribute,
      operator: c.operator as Operator,
      values: [...c.values],
    })),
  ),
  split: rule.distributions.length > 0,
  variantKey: rule.variantKey ?? '',
  distributions: rule.distributions.map((d) => ({ variantKey: d.variantKey, weight: d.weight })),
  bucketSalt: rule.bucketSalt,
});

const total = (splits: Split[]) => splits.reduce((sum, d) => sum + d.weight, 0);

export function RulesEditor({
  flagKey,
  rules,
  variants,
  segments,
}: {
  flagKey: string;
  rules: readonly LiveRule[];
  variants: string[];
  segments: readonly { readonly key: string; readonly name: string }[];
}) {
  const initial = rules.map(draftOf);
  const [drafts, setDrafts] = useState<Draft[]>(initial);
  const dirty = JSON.stringify(drafts) !== JSON.stringify(initial);
  const save = useAction<RulesEditorSetMutation>(setRules, 'feature-flags:flag:write');

  const problems = drafts.flatMap((d, i) => {
    const issues = [];
    if (d.split && total(d.distributions) !== 100) {
      issues.push(`rule ${i + 1}: split totals ${total(d.distributions)}%, needs 100%`);
    }
    if (!d.split && !d.variantKey) {
      issues.push(`rule ${i + 1}: pick a variant to serve`);
    }
    if (d.groups.some((g) => g.some((c) => !c.attribute.trim()))) {
      issues.push(`rule ${i + 1}: a constraint has no attribute`);
    }
    return issues;
  });

  const set = (index: number, patch: Partial<Draft>) =>
    setDrafts(drafts.map((d, i) => (i === index ? { ...d, ...patch } : d)));

  const move = (index: number, by: number) => {
    const next = [...drafts];
    const [rule] = next.splice(index, 1);
    next.splice(index + by, 0, rule);
    setDrafts(next);
  };

  const submit = () =>
    save.run(
      {
        flagKey,
        rules: drafts.map((d, rank) => ({
          rank,
          segmentKey: d.segmentKey || null,
          variantKey: d.split ? null : d.variantKey,
          distributions: d.split ? d.distributions : [],
          constraintGroups: d.groups
            .filter((g) => g.length)
            .map((g) => g.map((c) => ({ ...c, attribute: c.attribute.trim() }))),
          bucketSalt: d.bucketSalt,
        })),
      },
      `Saved ${drafts.length} rule${drafts.length === 1 ? '' : 's'} on ${flagKey}`,
    );

  return (
    <Card
      title="Rules"
      actions={
        <>
          {dirty ? (
            <Button variant="ghost" onClick={() => setDrafts(initial)}>
              <Undo2 className="size-4" />
              Discard
            </Button>
          ) : null}
          <Button
            variant="primary"
            busy={save.busy}
            disabled={!save.allowed || !dirty || problems.length > 0}
            title={save.denied ?? problems[0]}
            onClick={submit}
          >
            <Save className="size-4" />
            Save rules
          </Button>
        </>
      }
    >
      {drafts.length === 0 ? (
        <Empty>No rules: everyone gets the default variant.</Empty>
      ) : (
        <ol className="divide-y divide-line">
          {drafts.map((draft, index) => (
            <li key={index} className="space-y-3 p-4">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-muted">Rule {index + 1}</span>
                <div className="ml-auto flex gap-1">
                  <IconButton
                    title="Move up"
                    disabled={index === 0}
                    onClick={() => move(index, -1)}
                  >
                    <ArrowUp className="size-3.5" />
                  </IconButton>
                  <IconButton
                    title="Move down"
                    disabled={index === drafts.length - 1}
                    onClick={() => move(index, 1)}
                  >
                    <ArrowDown className="size-3.5" />
                  </IconButton>
                  <IconButton
                    title="Remove rule"
                    onClick={() => setDrafts(drafts.filter((_, i) => i !== index))}
                  >
                    <Trash2 className="size-3.5" />
                  </IconButton>
                </div>
              </div>
              <div className="grid gap-3 md:grid-cols-[6rem_1fr]">
                <span className="pt-1.5 text-xs text-muted">When</span>
                <div className="space-y-2">
                  <select
                    value={draft.segmentKey}
                    onChange={(e) => set(index, { segmentKey: e.target.value })}
                    className={inputClass}
                  >
                    <option value="">any context</option>
                    {segments.map((s) => (
                      <option key={s.key} value={s.key}>
                        in segment {s.name || s.key}
                      </option>
                    ))}
                  </select>
                  {draft.groups.map((group, g) => (
                    <div key={g} className="rounded-md border border-line p-2">
                      <div className="mb-1.5 flex items-center justify-between text-xs text-muted">
                        <span>{g === 0 ? 'and matches' : 'and also matches'} one of</span>
                        <button
                          type="button"
                          onClick={() =>
                            set(index, { groups: draft.groups.filter((_, i) => i !== g) })
                          }
                          className="hover:text-fg"
                        >
                          remove group
                        </button>
                      </div>
                      <ConstraintsEditor
                        constraints={group}
                        joiner="or"
                        onChange={(next) =>
                          set(index, {
                            groups: draft.groups.map((existing, i) => (i === g ? next : existing)),
                          })
                        }
                      />
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      set(index, {
                        groups: [...draft.groups, [{ attribute: '', operator: 'EQ', values: [] }]],
                      })
                    }
                    className="inline-flex items-center gap-1 text-xs text-accent hover:underline"
                  >
                    <Plus className="size-3" />
                    condition group
                  </button>
                </div>
                <span className="pt-1.5 text-xs text-muted">Serve</span>
                <div className="space-y-2">
                  <div className="flex items-center gap-3 text-sm">
                    <label className="flex items-center gap-1.5">
                      <input
                        type="radio"
                        checked={!draft.split}
                        onChange={() => set(index, { split: false })}
                      />
                      a variant
                    </label>
                    <label className="flex items-center gap-1.5">
                      <input
                        type="radio"
                        checked={draft.split}
                        onChange={() =>
                          set(index, {
                            split: true,
                            distributions: draft.distributions.length
                              ? draft.distributions
                              : variants.slice(0, 2).map((variantKey, i, all) => ({
                                  variantKey,
                                  weight: i === 0 ? 100 - 50 * (all.length - 1) : 50,
                                })),
                          })
                        }
                      />
                      a percentage split
                    </label>
                  </div>
                  {draft.split ? (
                    <SplitEditor
                      splits={draft.distributions}
                      variants={variants}
                      onChange={(distributions) => set(index, { distributions })}
                    />
                  ) : (
                    <select
                      value={draft.variantKey}
                      onChange={(e) => set(index, { variantKey: e.target.value })}
                      className={cn(inputClass, 'font-mono')}
                    >
                      <option value="" disabled>
                        variant…
                      </option>
                      {variants.map((v) => (
                        <option key={v} value={v}>
                          {v}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
      <div className="flex items-center gap-3 border-t border-line px-4 py-2.5">
        <button
          type="button"
          onClick={() =>
            setDrafts([
              ...drafts,
              {
                segmentKey: '',
                groups: [[{ attribute: '', operator: 'EQ', values: [] }]],
                split: false,
                variantKey: variants[0] ?? '',
                distributions: [],
                bucketSalt: '',
              },
            ])
          }
          className="inline-flex items-center gap-1 text-sm text-accent hover:underline"
        >
          <Plus className="size-3.5" />
          Add rule
        </button>
        {problems.length && dirty ? <span className="text-xs text-warn">{problems[0]}</span> : null}
        {dirty && !problems.length ? (
          <span className="text-xs text-muted">unsaved changes</span>
        ) : null}
      </div>
    </Card>
  );
}

function SplitEditor({
  splits,
  variants,
  onChange,
}: {
  splits: Split[];
  variants: string[];
  onChange: (next: Split[]) => void;
}) {
  const sum = total(splits);
  const unused = variants.filter((v) => !splits.some((s) => s.variantKey === v));

  return (
    <div className="space-y-1.5">
      {splits.map((s, i) => (
        <div key={s.variantKey} className="flex items-center gap-2">
          <span className="w-40 truncate font-mono text-sm">{s.variantKey}</span>
          <input
            type="number"
            min={0}
            max={100}
            value={s.weight}
            onChange={(e) =>
              onChange(
                splits.map((d, j) => (j === i ? { ...d, weight: Number(e.target.value) } : d)),
              )
            }
            className={cn(inputClass, 'w-20 text-right tabular-nums')}
          />
          <span className="text-xs text-muted">%</span>
          <div className="h-1.5 w-40 overflow-hidden rounded-full bg-subtle">
            <div className="h-full bg-accent" style={{ width: `${Math.min(100, s.weight)}%` }} />
          </div>
          <IconButton title="Remove" onClick={() => onChange(splits.filter((_, j) => j !== i))}>
            <Trash2 className="size-3.5" />
          </IconButton>
        </div>
      ))}
      <div className="flex items-center gap-3 text-xs">
        {unused.length ? (
          <select
            value=""
            onChange={(e) => onChange([...splits, { variantKey: e.target.value, weight: 0 }])}
            className={cn(inputClass, 'h-7 text-xs')}
          >
            <option value="" disabled>
              add variant…
            </option>
            {unused.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
        ) : null}
        <span className={cn(sum === 100 ? 'text-muted' : 'text-warn')}>total {sum}%</span>
      </div>
    </div>
  );
}

const IconButton = ({
  title,
  disabled,
  onClick,
  children,
}: {
  title: string;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) => (
  <button
    type="button"
    title={title}
    disabled={disabled}
    onClick={onClick}
    className="rounded p-1 text-muted hover:bg-subtle hover:text-fg disabled:opacity-30"
  >
    {children}
  </button>
);
