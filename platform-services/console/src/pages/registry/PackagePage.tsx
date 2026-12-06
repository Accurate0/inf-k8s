import { Archive, ArchiveRestore, Pencil, Plus, Save, Trash2, Undo2, X } from 'lucide-react';
import { useState } from 'react';
import { graphql, useLazyLoadQuery } from 'react-relay';
import { useNavigate, useParams } from 'react-router';
import { Action } from '@/components/Action';
import { Button, Card, Empty, External, Pill, Tag } from '@/components/ui';
import { useAction } from '@/lib/action';
import { cn } from '@/lib/cn';
import { promptDialog } from '@/lib/dialog';
import { absolute, ago, bytes, shortSha } from '@/lib/format';
import { Table, Td, Th } from '../infra/parts';
import type { PackagePageAddPublisherMutation } from './__generated__/PackagePageAddPublisherMutation.graphql';
import type { PackagePageArchiveMutation } from './__generated__/PackagePageArchiveMutation.graphql';
import type { PackagePageDeleteMutation } from './__generated__/PackagePageDeleteMutation.graphql';
import type { PackagePageQuery } from './__generated__/PackagePageQuery.graphql';
import type { PackagePageRemovePublisherMutation } from './__generated__/PackagePageRemovePublisherMutation.graphql';
import type { PackagePageUnarchiveMutation } from './__generated__/PackagePageUnarchiveMutation.graphql';
import type { PackagePageUnyankMutation } from './__generated__/PackagePageUnyankMutation.graphql';
import type { PackagePageUpdateMutation } from './__generated__/PackagePageUpdateMutation.graphql';
import type { PackagePageYankMutation } from './__generated__/PackagePageYankMutation.graphql';
import { NoAccess, RegistryHeader } from './RegistryPage';

const inputClass =
  'h-8 rounded-md border border-line bg-panel px-2 text-sm outline-none placeholder:text-muted focus:border-accent';

const updatePackage = graphql`
  mutation PackagePageUpdateMutation($name: String!, $input: RegistryUpdatePackageInput!) {
    registryUpdatePackage(name: $name, input: $input) {
      id
      description
      binaryName
      aliases
    }
  }
`;

const archivePackage = graphql`
  mutation PackagePageArchiveMutation($name: String!) {
    registryArchivePackage(name: $name) {
      id
      archived
    }
  }
`;

const unarchivePackage = graphql`
  mutation PackagePageUnarchiveMutation($name: String!) {
    registryUnarchivePackage(name: $name) {
      id
      archived
    }
  }
`;

const deletePackage = graphql`
  mutation PackagePageDeleteMutation($name: String!) {
    registryDeletePackage(name: $name)
  }
`;

const yankVersion = graphql`
  mutation PackagePageYankMutation($id: ID!, $reason: String) {
    registryYankVersion(id: $id, reason: $reason) {
      id
      yanked {
        at
        by
        reason
      }
    }
  }
`;

const unyankVersion = graphql`
  mutation PackagePageUnyankMutation($id: ID!) {
    registryUnyankVersion(id: $id) {
      id
      yanked {
        at
        by
        reason
      }
    }
  }
`;

const addPublisher = graphql`
  mutation PackagePageAddPublisherMutation($input: RegistryCreateTrustedPublisherInput!) {
    registryCreateTrustedPublisher(input: $input) {
      id
    }
  }
`;

const removePublisher = graphql`
  mutation PackagePageRemovePublisherMutation($id: ID!) {
    registryDeleteTrustedPublisher(id: $id)
  }
`;

const TARGET: Record<string, string> = {
  DARWIN_ARM_64: 'darwin-arm64',
  LINUX_AMD_64: 'linux-amd64',
  WASM: 'wasm',
};

export function PackagePage() {
  const { name = '' } = useParams();
  const navigate = useNavigate();
  const [bump, setBump] = useState(0);
  const [editing, setEditing] = useState(false);
  const refresh = () => setBump((n) => n + 1);

  const data = useLazyLoadQuery<PackagePageQuery>(
    graphql`
      query PackagePageQuery($name: String!) {
        registryPackage(name: $name) {
          id
          name
          description
          binaryName
          aliases
          archived
          createdAt
          versions {
            id
            version
            status
            signed
            publishedAt
            publishedBy
            targets
            artifacts {
              id
              target
              size
              sha256
            }
            source {
              gitRef
              sha
              repository {
                fullName
              }
              workflowRun {
                number
                url
              }
            }
            yanked {
              at
              by
              reason
            }
          }
          trustedPublishers {
            id
            provider
            refPattern
            workflow
            createdBy
            createdAt
            repository {
              fullName
            }
          }
        }
      }
    `,
    { name },
    { fetchKey: bump, fetchPolicy: 'store-and-network' },
  );

  const pkg = data.registryPackage;
  if (!pkg) {
    return <NoAccess scope="registry:package:read" />;
  }

  const versions = [...pkg.versions].sort((a, b) =>
    (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''),
  );

  return (
    <div>
      <RegistryHeader
        crumb={pkg.name}
        title={
          <span className="flex items-center gap-2">
            <span className="font-mono">{pkg.name}</span>
            {pkg.archived ? <Tag>archived</Tag> : null}
          </span>
        }
        actions={
          <>
            {pkg.archived ? (
              <Action<PackagePageUnarchiveMutation>
                mutation={unarchivePackage}
                variables={{ name: pkg.name }}
                scope="registry:package:write"
                done={`Restored ${pkg.name}`}
              >
                <ArchiveRestore className="size-4" />
                Restore
              </Action>
            ) : (
              <Action<PackagePageArchiveMutation>
                mutation={archivePackage}
                variables={{ name: pkg.name }}
                scope="registry:package:write"
                done={`Archived ${pkg.name}`}
                confirm={`Archive ${pkg.name}? It disappears from the catalog; installs keep working.`}
              >
                <Archive className="size-4" />
                Archive
              </Action>
            )}
            {versions.length === 0 ? (
              <Action<PackagePageDeleteMutation>
                mutation={deletePackage}
                variables={{ name: pkg.name }}
                scope="registry:package:write"
                done={`Deleted ${pkg.name}`}
                confirm={`Delete ${pkg.name}? It has no published versions.`}
                variant="danger"
                onDone={() => void navigate('/registry')}
              >
                <Trash2 className="size-4" />
                Delete
              </Action>
            ) : null}
          </>
        }
      />
      <div className="mx-auto max-w-[1600px] space-y-4 p-6">
        <Card
          title="Package"
          actions={
            <Button variant="ghost" onClick={() => setEditing((e) => !e)}>
              {editing ? <X className="size-4" /> : <Pencil className="size-3.5" />}
              {editing ? 'Cancel' : 'Edit'}
            </Button>
          }
        >
          {editing ? (
            <PackageForm
              name={pkg.name}
              description={pkg.description}
              binaryName={pkg.binaryName}
              aliases={pkg.aliases}
              onDone={() => setEditing(false)}
            />
          ) : (
            <dl className="grid gap-x-8 gap-y-3 p-4 text-sm md:grid-cols-4">
              <div className="md:col-span-2">
                <dt className="text-xs text-muted">Description</dt>
                <dd className="mt-0.5">{pkg.description || '—'}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Binary</dt>
                <dd className="mt-0.5 font-mono">
                  {pkg.binaryName}
                  {pkg.aliases.map((a) => (
                    <Tag key={a} className="ml-1">
                      {a}
                    </Tag>
                  ))}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Install</dt>
                <dd className="mt-0.5 font-mono text-xs">ortzi install {pkg.name}</dd>
              </div>
            </dl>
          )}
        </Card>
        <Card title={`Versions (${versions.length})`}>
          {versions.length === 0 ? (
            <Empty>Nothing published yet.</Empty>
          ) : (
            <Table
              head={
                <>
                  <Th>Version</Th>
                  <Th>Status</Th>
                  <Th>Targets</Th>
                  <Th>Source</Th>
                  <Th>Published</Th>
                  <Th />
                </>
              }
            >
              {versions.map((v) => (
                <tr key={v.id} className={cn(v.yanked && 'opacity-60')}>
                  <Td className="font-mono text-sm">{v.version}</Td>
                  <Td>
                    <div className="flex flex-wrap items-center gap-1">
                      {v.yanked ? (
                        <Pill health="degraded">
                          <span title={v.yanked.reason ?? undefined}>yanked</span>
                        </Pill>
                      ) : (
                        <Pill
                          health={
                            v.status === 'PUBLISHED' || v.status === 'published'
                              ? 'ready'
                              : 'progressing'
                          }
                        >
                          {v.status.toLowerCase()}
                        </Pill>
                      )}
                      {v.signed ? <Tag className="text-ok">signed</Tag> : <Tag>unsigned</Tag>}
                    </div>
                    {v.yanked ? (
                      <div className="mt-0.5 text-xs text-muted">
                        by {v.yanked.by} {ago(v.yanked.at)}
                        {v.yanked.reason ? `: ${v.yanked.reason}` : ''}
                      </div>
                    ) : null}
                  </Td>
                  <Td>
                    <div className="flex flex-wrap gap-1">
                      {v.artifacts.map((a) => (
                        <Tag key={a.id}>
                          <span title={a.sha256}>
                            {TARGET[a.target] ?? a.target} · {bytes(a.size)}
                          </span>
                        </Tag>
                      ))}
                    </div>
                  </Td>
                  <Td className="text-xs">
                    {v.source?.repository ? (
                      <>
                        <span className="font-mono">{v.source.repository.fullName}</span>
                        {v.source.sha ? (
                          <span className="font-mono text-muted"> @ {shortSha(v.source.sha)}</span>
                        ) : null}
                        {v.source.workflowRun ? (
                          <>
                            {' '}
                            ·{' '}
                            <External href={v.source.workflowRun.url}>
                              run #{v.source.workflowRun.number}
                            </External>
                          </>
                        ) : null}
                      </>
                    ) : (
                      <span className="text-muted">{v.publishedBy ?? '—'}</span>
                    )}
                  </Td>
                  <Td className="whitespace-nowrap" title={absolute(v.publishedAt)}>
                    {ago(v.publishedAt)}
                  </Td>
                  <Td className="text-right">
                    {v.yanked ? (
                      <Action<PackagePageUnyankMutation>
                        mutation={unyankVersion}
                        variables={{ id: v.id }}
                        scope="registry:package:write"
                        done={`Restored ${pkg.name}@${v.version}`}
                        variant="ghost"
                      >
                        <Undo2 className="size-3.5" />
                        Unyank
                      </Action>
                    ) : (
                      <YankButton id={v.id} label={`${pkg.name}@${v.version}`} />
                    )}
                  </Td>
                </tr>
              ))}
            </Table>
          )}
        </Card>
        <Publishers packageName={pkg.name} publishers={pkg.trustedPublishers} onChange={refresh} />
      </div>
    </div>
  );
}

function YankButton({ id, label }: { id: string; label: string }) {
  const yank = useAction<PackagePageYankMutation>(yankVersion, 'registry:package:write');

  return (
    <Button
      variant="ghost"
      busy={yank.busy}
      disabled={!yank.allowed}
      title={yank.denied ?? 'Stop new installs resolving to this version'}
      onClick={async () => {
        const reason = await promptDialog(`Yank ${label}? Give a reason, or leave empty.`, {
          action: 'Yank',
          danger: true,
          placeholder: 'reason (optional)',
        });
        if (reason === null) {
          return;
        }
        yank.run({ id, reason: reason.trim() || null }, `Yanked ${label}`);
      }}
    >
      Yank
    </Button>
  );
}

function PackageForm({
  name,
  description,
  binaryName,
  aliases,
  onDone,
}: {
  name: string;
  description: string;
  binaryName: string;
  aliases: readonly string[];
  onDone: () => void;
}) {
  const [text, setText] = useState(description);
  const [binary, setBinary] = useState(binaryName);
  const [names, setNames] = useState(aliases.join(', '));
  const update = useAction<PackagePageUpdateMutation>(updatePackage, 'registry:package:write');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();

    update.run(
      {
        name,
        input: {
          description: text.trim(),
          binaryName: binary.trim(),
          aliases: names
            .split(',')
            .map((a) => a.trim())
            .filter(Boolean),
        },
      },
      `Saved ${name}`,
      onDone,
    );
  };

  return (
    <form onSubmit={submit} className="space-y-3 p-4">
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="description"
        className={cn(inputClass, 'w-full')}
      />
      <div className="flex flex-wrap gap-2">
        <input
          value={binary}
          onChange={(e) => setBinary(e.target.value)}
          placeholder="binary name"
          required
          className={cn(inputClass, 'w-48 font-mono')}
        />
        <input
          value={names}
          onChange={(e) => setNames(e.target.value)}
          placeholder="aliases, comma separated"
          className={cn(inputClass, 'w-72 font-mono')}
        />
      </div>
      <Button
        type="submit"
        variant="primary"
        busy={update.busy}
        disabled={!update.allowed}
        title={update.denied}
      >
        <Save className="size-4" />
        Save
      </Button>
    </form>
  );
}

function Publishers({
  packageName,
  publishers,
  onChange,
}: {
  packageName: string;
  publishers: readonly {
    readonly id: string;
    readonly provider: string;
    readonly refPattern: string | null | undefined;
    readonly workflow: string | null | undefined;
    readonly createdBy: string;
    readonly createdAt: string;
    readonly repository: { readonly fullName: string };
  }[];
  onChange: () => void;
}) {
  const [adding, setAdding] = useState(false);
  const [repository, setRepository] = useState('');
  const [refPattern, setRefPattern] = useState('refs/heads/main');
  const [workflow, setWorkflow] = useState('');
  const add = useAction<PackagePageAddPublisherMutation>(addPublisher, 'registry:publisher:manage');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();

    add.run(
      {
        input: {
          package: packageName,
          repository: repository.trim(),
          refPattern: refPattern.trim() || null,
          workflow: workflow.trim() || null,
        },
      },
      `${repository.trim()} can publish ${packageName}`,
      () => {
        setAdding(false);
        onChange();
      },
    );
  };

  return (
    <Card
      title="Trusted publishers"
      actions={
        <Button variant="ghost" onClick={() => setAdding((a) => !a)}>
          {adding ? <X className="size-4" /> : <Plus className="size-4" />}
          {adding ? 'Cancel' : 'Publisher'}
        </Button>
      }
    >
      {adding ? (
        <form onSubmit={submit} className="flex flex-wrap gap-2 border-b border-line p-4">
          <input
            value={repository}
            onChange={(e) => setRepository(e.target.value)}
            placeholder="owner/repo"
            required
            className={cn(inputClass, 'w-56 font-mono')}
          />
          <input
            value={refPattern}
            onChange={(e) => setRefPattern(e.target.value)}
            placeholder="ref pattern"
            className={cn(inputClass, 'w-48 font-mono')}
          />
          <input
            value={workflow}
            onChange={(e) => setWorkflow(e.target.value)}
            placeholder="workflow file, any when empty"
            className={cn(inputClass, 'w-64 font-mono')}
          />
          <Button
            type="submit"
            variant="primary"
            busy={add.busy}
            disabled={!add.allowed}
            title={add.denied}
          >
            Add
          </Button>
        </form>
      ) : null}
      {publishers.length === 0 ? (
        <Empty>No CI workflow may publish this package yet.</Empty>
      ) : (
        <Table
          head={
            <>
              <Th>Repository</Th>
              <Th>Ref</Th>
              <Th>Workflow</Th>
              <Th>Added</Th>
              <Th />
            </>
          }
        >
          {publishers.map((p) => (
            <tr key={p.id}>
              <Td className="font-mono text-sm">
                {p.repository.fullName} <Tag>{p.provider}</Tag>
              </Td>
              <Td className="font-mono text-xs">{p.refPattern ?? 'any'}</Td>
              <Td className="font-mono text-xs">{p.workflow ?? 'any'}</Td>
              <Td className="text-xs text-muted" title={absolute(p.createdAt)}>
                {p.createdBy} · {ago(p.createdAt)}
              </Td>
              <Td className="text-right">
                <Action<PackagePageRemovePublisherMutation>
                  mutation={removePublisher}
                  variables={{ id: p.id }}
                  scope="registry:publisher:manage"
                  done="Publisher removed"
                  confirm={`Stop ${p.repository.fullName} publishing ${packageName}?`}
                  variant="ghost"
                  onDone={onChange}
                >
                  <Trash2 className="size-3.5" />
                </Action>
              </Td>
            </tr>
          ))}
        </Table>
      )}
    </Card>
  );
}
