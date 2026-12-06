import { Check, Copy, KeyRound, Pencil, Plus, RefreshCw, Save, X } from 'lucide-react';
import { useState } from 'react';
import { graphql, useLazyLoadQuery } from 'react-relay';
import { Button, Card, Empty, Pill, Tag } from '@/components/ui';
import { useAction } from '@/lib/action';
import { cn } from '@/lib/cn';
import { confirmDialog } from '@/lib/dialog';
import { absolute, ago } from '@/lib/format';
import { Table, Td, Th } from '../infra/parts';
import type { KeysTabCreateMutation } from './__generated__/KeysTabCreateMutation.graphql';
import type { KeysTabQuery } from './__generated__/KeysTabQuery.graphql';
import type { KeysTabRegenerateMutation } from './__generated__/KeysTabRegenerateMutation.graphql';
import type { KeysTabUpdateMutation } from './__generated__/KeysTabUpdateMutation.graphql';
import { NoAccess } from './AiPage';

const inputClass =
  'h-8 rounded-md border border-line bg-panel px-2 text-sm outline-none placeholder:text-muted focus:border-accent';

const createKey = graphql`
  mutation KeysTabCreateMutation($input: AiGatewayCreateKeyInput!) {
    aiGatewayCreateKey(input: $input) {
      secret
      key {
        id
        name
      }
    }
  }
`;

const updateKey = graphql`
  mutation KeysTabUpdateMutation($id: ID!, $input: AiGatewayUpdateKeyInput!) {
    aiGatewayUpdateKey(id: $id, input: $input) {
      id
      name
      allowedModels
      monthlyTokenBudget
      revoked
    }
  }
`;

const regenerateKey = graphql`
  mutation KeysTabRegenerateMutation($id: ID!) {
    aiGatewayRegenerateKey(id: $id) {
      secret
      key {
        id
      }
    }
  }
`;

type Key = {
  readonly id: string;
  readonly name: string;
  readonly allowedModels: readonly string[];
  readonly monthlyTokenBudget: number | null | undefined;
  readonly revoked: boolean;
  readonly createdAt: string;
  readonly monthToDateTokens: number;
};

export function KeysTab() {
  const [bump, setBump] = useState(0);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [secret, setSecret] = useState<{ name: string; secret: string } | null>(null);
  const [revoked, setRevoked] = useState(false);
  const refresh = () => setBump((n) => n + 1);

  const data = useLazyLoadQuery<KeysTabQuery>(
    graphql`
      query KeysTabQuery {
        aiGatewayKeys {
          id
          name
          allowedModels
          monthlyTokenBudget
          revoked
          createdAt
          monthToDateTokens
        }
        aiGatewayModels {
          name
        }
      }
    `,
    {},
    { fetchKey: bump, fetchPolicy: 'store-and-network' },
  );

  if (!data.aiGatewayKeys) {
    return <NoAccess scope="ai-gateway:key:read" />;
  }

  const models = (data.aiGatewayModels ?? []).map((m) => m.name).sort();
  const keys = data.aiGatewayKeys.filter((k) => revoked || !k.revoked);

  return (
    <div className="space-y-4">
      {secret ? <SecretBanner {...secret} onClose={() => setSecret(null)} /> : null}
      <div className="flex items-center gap-3">
        <label className="flex items-center gap-1.5 text-xs text-muted">
          <input type="checkbox" checked={revoked} onChange={(e) => setRevoked(e.target.checked)} />
          revoked
        </label>
        <Button variant="primary" className="ml-auto" onClick={() => setCreating((c) => !c)}>
          {creating ? <X className="size-4" /> : <Plus className="size-4" />}
          {creating ? 'Cancel' : 'New key'}
        </Button>
      </div>
      {creating ? (
        <KeyForm
          models={models}
          onCreated={(created) => {
            setCreating(false);
            setSecret(created);
            refresh();
          }}
          onCancel={() => setCreating(false)}
        />
      ) : null}
      <Card>
        {keys.length === 0 ? (
          <Empty>No keys.</Empty>
        ) : (
          <Table
            head={
              <>
                <Th>Name</Th>
                <Th>Models</Th>
                <Th>This month</Th>
                <Th>Created</Th>
                <Th>State</Th>
                <Th />
              </>
            }
          >
            {keys.map((key) =>
              editing === key.id ? (
                <tr key={key.id}>
                  <Td colSpan={6} className="bg-subtle/40">
                    <KeyForm
                      existing={key}
                      models={models}
                      onCancel={() => setEditing(null)}
                      onSaved={() => setEditing(null)}
                    />
                  </Td>
                </tr>
              ) : (
                <KeyRow
                  key={key.id}
                  apiKey={key}
                  onEdit={() => setEditing(key.id)}
                  onSecret={(s) => setSecret({ name: key.name, secret: s })}
                />
              ),
            )}
          </Table>
        )}
      </Card>
    </div>
  );
}

function KeyRow({
  apiKey,
  onEdit,
  onSecret,
}: {
  apiKey: Key;
  onEdit: () => void;
  onSecret: (secret: string) => void;
}) {
  const update = useAction<KeysTabUpdateMutation>(updateKey, 'ai-gateway:key:write');
  const regenerate = useAction<KeysTabRegenerateMutation>(regenerateKey, 'ai-gateway:key:write');
  const budget = apiKey.monthlyTokenBudget;
  const used = budget ? Math.min(100, (apiKey.monthToDateTokens / budget) * 100) : null;

  return (
    <tr className={cn(apiKey.revoked && 'opacity-60')}>
      <Td className="font-medium">{apiKey.name}</Td>
      <Td>
        {apiKey.allowedModels.length ? (
          <div className="flex max-w-md flex-wrap gap-1">
            {apiKey.allowedModels.map((m) => (
              <Tag key={m}>{m}</Tag>
            ))}
          </div>
        ) : (
          <span className="text-xs text-muted">any model</span>
        )}
      </Td>
      <Td>
        <div className="min-w-40 text-xs">
          <span className="tabular-nums">{apiKey.monthToDateTokens.toLocaleString()}</span>
          <span className="text-muted">
            {' '}
            tokens{budget ? ` of ${budget.toLocaleString()}` : ''}
          </span>
          {used != null ? (
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-subtle">
              <div
                className={cn(
                  'h-full rounded-full',
                  used > 90 ? 'bg-bad' : used > 70 ? 'bg-warn' : 'bg-accent',
                )}
                style={{ width: `${used}%` }}
              />
            </div>
          ) : null}
        </div>
      </Td>
      <Td className="whitespace-nowrap" title={absolute(apiKey.createdAt)}>
        {ago(apiKey.createdAt)}
      </Td>
      <Td>
        <Pill health={apiKey.revoked ? 'suspended' : 'ready'}>
          {apiKey.revoked ? 'revoked' : 'active'}
        </Pill>
      </Td>
      <Td className="text-right whitespace-nowrap">
        <div className="inline-flex gap-1">
          <Button variant="ghost" title="Edit" onClick={onEdit}>
            <Pencil className="size-3.5" />
          </Button>
          {apiKey.revoked ? (
            <Button
              variant="ghost"
              busy={update.busy}
              disabled={!update.allowed}
              title={update.denied}
              onClick={() =>
                update.run({ id: apiKey.id, input: { revoked: false } }, `Restored ${apiKey.name}`)
              }
            >
              Restore
            </Button>
          ) : (
            <>
              <Button
                variant="ghost"
                busy={regenerate.busy}
                disabled={!regenerate.allowed}
                title={regenerate.denied ?? 'Issue a new secret; the old one stops working'}
                onClick={async () => {
                  if (
                    !(await confirmDialog(
                      `Regenerate ${apiKey.name}? Its current secret stops working.`,
                      { action: 'Regenerate', danger: true },
                    ))
                  ) {
                    return;
                  }
                  regenerate.run({ id: apiKey.id }, `New secret for ${apiKey.name}`, (response) =>
                    onSecret(response.aiGatewayRegenerateKey.secret),
                  );
                }}
              >
                <RefreshCw className="size-3.5" />
              </Button>
              <Button
                variant="danger"
                busy={update.busy}
                disabled={!update.allowed}
                title={update.denied}
                onClick={async () => {
                  if (
                    !(await confirmDialog(`Revoke ${apiKey.name}? Requests with it are refused.`, {
                      action: 'Revoke',
                      danger: true,
                    }))
                  ) {
                    return;
                  }
                  update.run({ id: apiKey.id, input: { revoked: true } }, `Revoked ${apiKey.name}`);
                }}
              >
                Revoke
              </Button>
            </>
          )}
        </div>
      </Td>
    </tr>
  );
}

function KeyForm({
  existing,
  models,
  onCreated,
  onSaved,
  onCancel,
}: {
  existing?: Key;
  models: string[];
  onCreated?: (created: { name: string; secret: string }) => void;
  onSaved?: () => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(existing?.name ?? '');
  const [allowed, setAllowed] = useState<string[]>([...(existing?.allowedModels ?? [])]);
  const [budget, setBudget] = useState(existing?.monthlyTokenBudget?.toString() ?? '');
  const create = useAction<KeysTabCreateMutation>(createKey, 'ai-gateway:key:write');
  const update = useAction<KeysTabUpdateMutation>(updateKey, 'ai-gateway:key:write');
  const action = existing ? update : create;

  const toggle = (model: string) =>
    setAllowed(allowed.includes(model) ? allowed.filter((m) => m !== model) : [...allowed, model]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();

    const monthlyTokenBudget = budget.trim() ? Number(budget) : null;
    if (existing) {
      update.run(
        {
          id: existing.id,
          input: { name: name.trim(), allowedModels: allowed, monthlyTokenBudget },
        },
        `Saved ${name.trim()}`,
        onSaved,
      );
      return;
    }

    create.run(
      { input: { name: name.trim(), allowedModels: allowed, monthlyTokenBudget } },
      `Created ${name.trim()}`,
      (response) =>
        onCreated?.({
          name: response.aiGatewayCreateKey.key.name,
          secret: response.aiGatewayCreateKey.secret,
        }),
    );
  };

  return (
    <Card
      title={existing ? undefined : 'New key'}
      className={cn(existing && 'border-0 bg-transparent')}
    >
      <form onSubmit={submit} className="space-y-3 p-4">
        <div className="flex flex-wrap gap-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="name"
            required
            className={cn(inputClass, 'w-64')}
          />
          <input
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            type="number"
            min={1}
            placeholder="monthly token budget"
            title="empty means no budget"
            className={cn(inputClass, 'w-52')}
          />
        </div>
        <div>
          <p className="mb-1.5 text-xs text-muted">
            Allowed models; none selected allows any model.
          </p>
          <div className="flex flex-wrap gap-1.5">
            {models.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => toggle(m)}
                className={cn(
                  'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-xs',
                  allowed.includes(m)
                    ? 'border-accent bg-accent/10 text-fg'
                    : 'border-line text-muted hover:text-fg',
                )}
              >
                {allowed.includes(m) ? <Check className="size-3" /> : null}
                {m}
              </button>
            ))}
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            type="submit"
            variant="primary"
            busy={action.busy}
            disabled={!action.allowed}
            title={action.denied}
          >
            {existing ? <Save className="size-4" /> : <KeyRound className="size-4" />}
            {existing ? 'Save' : 'Create key'}
          </Button>
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        </div>
      </form>
    </Card>
  );
}

function SecretBanner({
  name,
  secret,
  onClose,
}: {
  name: string;
  secret: string;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);

  return (
    <Card className="border-warn/40">
      <div className="flex flex-wrap items-center gap-3 p-4">
        <KeyRound className="size-4 text-warn" />
        <span className="text-sm">
          Secret for <strong>{name}</strong>. It is shown only now:
        </span>
        <code className="rounded bg-subtle px-2 py-1 font-mono text-xs select-all">{secret}</code>
        <Button
          variant="ghost"
          onClick={() => {
            void navigator.clipboard.writeText(secret);
            setCopied(true);
          }}
        >
          {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
          {copied ? 'Copied' : 'Copy'}
        </Button>
        <Button variant="ghost" className="ml-auto" onClick={onClose}>
          <X className="size-4" />
        </Button>
      </div>
    </Card>
  );
}
