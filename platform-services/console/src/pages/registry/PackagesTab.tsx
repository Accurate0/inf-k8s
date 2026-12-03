import { Search } from 'lucide-react';
import { useState } from 'react';
import { graphql, useLazyLoadQuery } from 'react-relay';
import { Link } from 'react-router';
import { Card, Empty, Pill, Tag } from '@/components/ui';
import { absolute, ago } from '@/lib/format';
import { Table, Td, Th } from '../infra/parts';
import type { PackagesTabQuery } from './__generated__/PackagesTabQuery.graphql';
import { NoAccess } from './RegistryPage';

export function PackagesTab() {
  const [filter, setFilter] = useState('');
  const data = useLazyLoadQuery<PackagesTabQuery>(
    graphql`
      query PackagesTabQuery {
        registryPackages {
          id
          name
          description
          binaryName
          latestVersion {
            version
            signed
            publishedAt
            publishedBy
            yanked {
              at
            }
          }
        }
      }
    `,
    {},
    { fetchPolicy: 'store-and-network' },
  );

  if (!data.registryPackages) {
    return <NoAccess scope="registry:package:read" />;
  }

  const needle = filter.trim().toLowerCase();
  const packages = [...data.registryPackages]
    .filter((p) => `${p.name} ${p.description}`.toLowerCase().includes(needle))
    .sort((a, b) =>
      (b.latestVersion?.publishedAt ?? '').localeCompare(a.latestVersion?.publishedAt ?? ''),
    );

  return (
    <div className="space-y-4">
      <label className="flex h-8 w-72 items-center gap-2 rounded-md border border-line bg-panel px-2.5 text-sm">
        <Search className="size-4 text-muted" />
        <input
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Filter packages"
          className="flex-1 bg-transparent outline-none placeholder:text-muted"
        />
      </label>
      <Card>
        {packages.length === 0 ? (
          <Empty>No packages{needle ? ' match' : ''}.</Empty>
        ) : (
          <Table
            head={
              <>
                <Th>Package</Th>
                <Th>Latest</Th>
                <Th>Published</Th>
                <Th>By</Th>
              </>
            }
          >
            {packages.map((p) => (
              <tr key={p.id}>
                <Td>
                  <Link
                    to={`/registry/${encodeURIComponent(p.name)}`}
                    className="font-mono text-accent hover:underline"
                  >
                    {p.name}
                  </Link>
                  {p.binaryName !== p.name ? <Tag className="ml-2">{p.binaryName}</Tag> : null}
                  <div className="mt-0.5 max-w-xl truncate text-xs text-muted">{p.description}</div>
                </Td>
                <Td>
                  {p.latestVersion ? (
                    <span className="inline-flex items-center gap-1.5">
                      <span className="font-mono text-sm">{p.latestVersion.version}</span>
                      {p.latestVersion.yanked ? (
                        <Pill health="degraded">yanked</Pill>
                      ) : p.latestVersion.signed ? (
                        <Pill health="ready">signed</Pill>
                      ) : (
                        <Pill health="progressing">unsigned</Pill>
                      )}
                    </span>
                  ) : (
                    <span className="text-muted">none</span>
                  )}
                </Td>
                <Td className="whitespace-nowrap" title={absolute(p.latestVersion?.publishedAt)}>
                  {ago(p.latestVersion?.publishedAt)}
                </Td>
                <Td className="text-xs text-muted">{p.latestVersion?.publishedBy ?? '—'}</Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </div>
  );
}
