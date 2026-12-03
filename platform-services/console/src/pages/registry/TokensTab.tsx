import { Plus, X } from 'lucide-react';
import { useState } from 'react';
import { graphql, useLazyLoadQuery } from 'react-relay';
import { Action } from '@/components/Action';
import { Button, Card, Empty, Pill, Tag } from '@/components/ui';
import { useAction } from '@/lib/action';
import { cn } from '@/lib/cn';
import { absolute, ago } from '@/lib/format';
import { Table, Td, Th } from '../infra/parts';
import type { TokensTabCreateMutation } from './__generated__/TokensTabCreateMutation.graphql';
import type { TokensTabQuery } from './__generated__/TokensTabQuery.graphql';
import type { TokensTabRevokeMutation } from './__generated__/TokensTabRevokeMutation.graphql';
import { NoAccess, SecretBanner } from './RegistryPage';

const inputClass =
  'h-8 rounded-md border border-line bg-panel px-2 text-sm outline-none placeholder:text-muted focus:border-accent';

const createToken = graphql`
  mutation TokensTabCreateMutation($input: RegistryCreatePublishTokenInput!) {
    registryCreatePublishToken(input: $input) {
      secret
      token {
        id
        name
      }
    }
  }
`;

const revokeToken = graphql`
  mutation TokensTabRevokeMutation($id: ID!) {
    registryRevokePublishToken(id: $id) {
      id
      revokedAt
    }
  }
`;

export function TokensTab() {
  const [bump, setBump] = useState(0);
  const [creating, setCreating] = useState(false);
  const [revoked, setRevoked] = useState(false);
  const [secret, setSecret] = useState<{ name: string; secret: string } | null>(null);
  const data = useLazyLoadQuery<TokensTabQuery>(
    graphql`
      query TokensTabQuery {
        registryPublishTokens {
          id
          name
          prefix
          scopes {
            ecosystem
            package
          }
          createdBy
          createdAt
          expiresAt
          lastUsedAt
          revokedAt
        }
        registryPackages {
          name
        }
      }
    `,
    {},
    { fetchKey: bump, fetchPolicy: 'store-and-network' },
  );

  if (!data.registryPublishTokens) {
    return <NoAccess scope="registry:token:manage" />;
  }

  const tokens = data.registryPublishTokens.filter((t) => revoked || !t.revokedAt);
  const packages = (data.registryPackages ?? []).map((p) => p.name).sort();

  return (
    <div className="space-y-4">
      {secret ? <SecretBanner {...secret} onClose={() => setSecret(null)} /> : null}
      <div className="flex items-center gap-3">
        <p className="text-muted">
          For publishing from outside a trusted CI workflow; prefer a trusted publisher.
        </p>
        <label className="flex items-center gap-1.5 text-xs text-muted">
          <input type="checkbox" checked={revoked} onChange={(e) => setRevoked(e.target.checked)} />
          revoked
        </label>
        <Button variant="primary" className="ml-auto" onClick={() => setCreating((c) => !c)}>
          {creating ? <X className="size-4" /> : <Plus className="size-4" />}
          {creating ? 'Cancel' : 'New token'}
        </Button>
      </div>
      {creating ? (
        <TokenForm
          packages={packages}
          onCreated={(created) => {
            setCreating(false);
            setSecret(created);
            setBump((n) => n + 1);
          }}
        />
      ) : null}
      <Card>
        {tokens.length === 0 ? (
          <Empty>No publish tokens.</Empty>
        ) : (
          <Table
            head={
              <>
                <Th>Name</Th>
                <Th>Packages</Th>
                <Th>Created</Th>
                <Th>Last used</Th>
                <Th>Expires</Th>
                <Th />
              </>
            }
          >
            {tokens.map((t) => (
              <tr key={t.id} className={cn(t.revokedAt && 'opacity-60')}>
                <Td>
                  <div className="font-medium">{t.name}</div>
                  <div className="font-mono text-xs text-muted">{t.prefix}…</div>
                </Td>
                <Td>
                  <div className="flex max-w-md flex-wrap gap-1">
                    {t.scopes.map((s) => (
                      <Tag key={`${s.ecosystem}/${s.package}`}>{s.package}</Tag>
                    ))}
                  </div>
                </Td>
                <Td className="text-xs" title={absolute(t.createdAt)}>
                  {t.createdBy} · {ago(t.createdAt)}
                </Td>
                <Td className="text-xs" title={absolute(t.lastUsedAt)}>
                  {t.lastUsedAt ? ago(t.lastUsedAt) : <span className="text-muted">never</span>}
                </Td>
                <Td className="text-xs" title={absolute(t.expiresAt)}>
                  {t.expiresAt ? ago(t.expiresAt) : <span className="text-muted">never</span>}
                </Td>
                <Td className="text-right">
                  {t.revokedAt ? (
                    <Pill health="suspended">revoked {ago(t.revokedAt)}</Pill>
                  ) : (
                    <Action<TokensTabRevokeMutation>
                      mutation={revokeToken}
                      variables={{ id: t.id }}
                      scope="registry:token:manage"
                      done={`Revoked ${t.name}`}
                      confirm={`Revoke ${t.name}? Publishes with it are refused.`}
                      variant="danger"
                    >
                      Revoke
                    </Action>
                  )}
                </Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </div>
  );
}

function TokenForm({
  packages,
  onCreated,
}: {
  packages: string[];
  onCreated: (created: { name: string; secret: string }) => void;
}) {
  const [name, setName] = useState('');
  const [chosen, setChosen] = useState<string[]>([]);
  const [days, setDays] = useState('90');
  const create = useAction<TokensTabCreateMutation>(createToken, 'registry:token:manage');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();

    create.run(
      {
        input: {
          name: name.trim(),
          packages: chosen,
          expiresInDays: days.trim() ? Number(days) : null,
        },
      },
      `Created ${name.trim()}`,
      (response) =>
        onCreated({
          name: response.registryCreatePublishToken.token.name,
          secret: response.registryCreatePublishToken.secret,
        }),
    );
  };

  return (
    <Card title="New publish token">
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
            value={days}
            onChange={(e) => setDays(e.target.value)}
            type="number"
            min={1}
            placeholder="expires in days"
            title="empty never expires"
            className={cn(inputClass, 'w-40')}
          />
        </div>
        <div>
          <p className="mb-1.5 text-xs text-muted">Packages it may publish:</p>
          <div className="flex flex-wrap gap-1.5">
            {packages.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() =>
                  setChosen(chosen.includes(p) ? chosen.filter((c) => c !== p) : [...chosen, p])
                }
                className={cn(
                  'rounded-md border px-2 py-0.5 font-mono text-xs',
                  chosen.includes(p)
                    ? 'border-accent bg-accent/10 text-fg'
                    : 'border-line text-muted hover:text-fg',
                )}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
        <Button
          type="submit"
          variant="primary"
          busy={create.busy}
          disabled={!create.allowed || chosen.length === 0}
          title={create.denied ?? (chosen.length ? undefined : 'pick at least one package')}
        >
          Create token
        </Button>
      </form>
    </Card>
  );
}
