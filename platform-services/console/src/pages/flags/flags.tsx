import { Plus, X } from 'lucide-react';
import { Card, Empty, Tag } from '@/components/ui';
import { cn } from '@/lib/cn';
import { type Constraint, OPERATORS, type Operator, parseLoose, show } from './flag';

export const inputClass =
  'h-8 rounded-md border border-line bg-panel px-2 text-sm outline-none placeholder:text-muted focus:border-accent';

export const NoAccess = () => (
  <Card>
    <Empty>
      The graph returned nothing here; your token may lack the <Tag>feature-flags:flag:read</Tag>{' '}
      scope.
    </Empty>
  </Card>
);

export function ValueInput({
  type,
  value,
  onChange,
  className,
}: {
  type: string;
  value: string;
  onChange: (text: string) => void;
  className?: string;
}) {
  if (type === 'BOOLEAN') {
    return (
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(inputClass, className)}
      >
        <option value="true">true</option>
        <option value="false">false</option>
      </select>
    );
  }

  if (type === 'OBJECT') {
    return (
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={Math.min(10, Math.max(2, value.split('\n').length))}
        spellCheck={false}
        className={cn(
          'w-full rounded-md border border-line bg-panel p-2 font-mono text-xs outline-none focus:border-accent',
          className,
        )}
      />
    );
  }

  return (
    <input
      value={value}
      onChange={(e) => onChange(e.target.value)}
      inputMode={type === 'STRING' ? undefined : 'decimal'}
      className={cn(inputClass, 'font-mono', className)}
    />
  );
}

export function ConstraintsEditor({
  constraints,
  onChange,
  joiner = 'and',
}: {
  constraints: Constraint[];
  onChange: (next: Constraint[]) => void;
  joiner?: 'and' | 'or';
}) {
  const set = (index: number, patch: Partial<Constraint>) =>
    onChange(constraints.map((c, i) => (i === index ? { ...c, ...patch } : c)));

  return (
    <div className="space-y-1.5">
      {constraints.map((c, index) => (
        <div key={index} className="flex flex-wrap items-center gap-1.5">
          {index > 0 ? <span className="w-7 text-xs text-muted">{joiner}</span> : null}
          <input
            value={c.attribute}
            onChange={(e) => set(index, { attribute: e.target.value })}
            placeholder={c.operator === 'FLAG_MATCHES' ? 'flag key' : 'attribute'}
            className={cn(inputClass, 'w-40 font-mono')}
          />
          <select
            value={c.operator}
            onChange={(e) => set(index, { operator: e.target.value as Operator })}
            className={inputClass}
          >
            {OPERATORS.map((op) => (
              <option key={op} value={op}>
                {op.toLowerCase().replace(/_/g, ' ')}
              </option>
            ))}
          </select>
          {c.operator === 'EXISTS' ? null : (
            <input
              key={`${index}:${JSON.stringify(c.values)}`}
              defaultValue={c.values.map(show).join(', ')}
              onBlur={(e) =>
                set(index, {
                  values: e.target.value
                    .split(',')
                    .map((v) => v.trim())
                    .filter(Boolean)
                    .map(parseLoose),
                })
              }
              placeholder={
                c.operator === 'FLAG_MATCHES' ? 'variant keys' : 'values, comma separated'
              }
              className={cn(inputClass, 'min-w-48 flex-1 font-mono')}
            />
          )}
          <button
            type="button"
            onClick={() => onChange(constraints.filter((_, i) => i !== index))}
            className="rounded p-1 text-muted hover:bg-subtle hover:text-fg"
            title="Remove"
          >
            <X className="size-3.5" />
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={() => onChange([...constraints, { attribute: '', operator: 'EQ', values: [] }])}
        className="inline-flex items-center gap-1 text-xs text-accent hover:underline"
      >
        <Plus className="size-3" />
        constraint
      </button>
    </div>
  );
}
