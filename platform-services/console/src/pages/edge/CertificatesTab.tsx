import { graphql, useLazyLoadQuery } from 'react-relay';
import { Card, Empty, Pill, Tag } from '@/components/ui';
import { absolute } from '@/lib/format';
import { usePoll } from '@/lib/infra';
import { Table, Td, Th } from '../infra/parts';
import type { CertificatesTabQuery } from './__generated__/CertificatesTabQuery.graphql';
import { certificateHealth, expiresIn } from '@/lib/edge';

export function CertificatesTab() {
  const fetchKey = usePoll();
  const { certManagerCertificates: certificates } = useLazyLoadQuery<CertificatesTabQuery>(
    graphql`
      query CertificatesTabQuery {
        certManagerCertificates {
          name
          namespace
          secretName
          dnsNames
          issuer
          ready
          message
          notAfter
          renewalTime
        }
      }
    `,
    {},
    { fetchKey, fetchPolicy: 'store-and-network' },
  );

  if (!certificates) {
    return (
      <Card>
        <Empty>
          The graph returned no certificates; your token may lack the{' '}
          <Tag>gateway:certificate:read</Tag> scope.
        </Empty>
      </Card>
    );
  }

  return (
    <Card title={`${certificates.length} certificates, soonest to expire first`}>
      <Table
        head={
          <>
            <Th>Certificate</Th>
            <Th>Names</Th>
            <Th>Issuer</Th>
            <Th>Expires</Th>
            <Th>Renews</Th>
            <Th>Secret</Th>
          </>
        }
      >
        {certificates.map((cert) => (
          <tr key={`${cert.namespace}/${cert.name}`} className="align-top">
            <Td>
              <div className="flex items-center gap-2">
                <Pill health={certificateHealth(cert)}>{cert.ready ? 'ready' : 'not ready'}</Pill>
                <span className="font-mono text-sm">{cert.name}</span>
                <Tag>{cert.namespace}</Tag>
              </div>
              {cert.message ? <p className="mt-1 text-xs text-bad">{cert.message}</p> : null}
            </Td>
            <Td className="font-mono text-xs">{cert.dnsNames.join(', ') || '—'}</Td>
            <Td className="text-xs text-muted">{cert.issuer ?? '—'}</Td>
            <Td className="font-mono text-xs" title={absolute(cert.notAfter)}>
              {expiresIn(cert.notAfter)}
            </Td>
            <Td className="font-mono text-xs text-muted" title={absolute(cert.renewalTime)}>
              {expiresIn(cert.renewalTime)}
            </Td>
            <Td className="font-mono text-xs text-muted">{cert.secretName ?? '—'}</Td>
          </tr>
        ))}
      </Table>
    </Card>
  );
}
