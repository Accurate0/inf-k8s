import { graphql, useLazyLoadQuery } from 'react-relay';
import { Card, Empty, Field, Pill } from '@/components/ui';
import { cn } from '@/lib/cn';
import { absolute, ago, bytes } from '@/lib/format';
import { ratio, usePoll } from '@/lib/infra';
import type { Health } from '@/lib/status';
import type { UnraidPageQuery } from './__generated__/UnraidPageQuery.graphql';
import { Bar, PageHeader, Table, Td, Th } from './parts';

const kb = (value: number | null | undefined) => (value == null ? null : value * 1024);

type Disk = {
  readonly status: string | null | undefined;
  readonly spinning: boolean | null | undefined;
};

const diskOk = (status: string | null | undefined) => /(^|_)ok$/i.test(status ?? '');

const diskLabel = (status: string | null | undefined) =>
  diskOk(status) ? 'ok' : (status?.toLowerCase().replace(/^disk_/, '') ?? 'unknown');

// a spun-down disk is idle, not failing; only a status other than ok is a problem
function diskHealth(disk: Disk): Health {
  if (!disk.status) {
    return 'unknown';
  }
  if (!diskOk(disk.status)) {
    return 'degraded';
  }
  return disk.spinning === false ? 'suspended' : 'ready';
}

export function UnraidPage() {
  const fetchKey = usePoll();
  const data = useLazyLoadQuery<UnraidPageQuery>(
    graphql`
      query UnraidPageQuery {
        homeUnraid {
          recordedAt
          array {
            state
            kilobytesUsed
            kilobytesFree
            kilobytesTotal
            parityStatus
            parityProgress
            parityErrors
            parityRunning
          }
          disks {
            name
            kind
            status
            temperature
            fsUsedKb
            fsSizeKb
            errors
            spinning
          }
        }
      }
    `,
    {},
    { fetchKey, fetchPolicy: 'store-and-network' },
  );

  const unraid = data.homeUnraid;
  if (!unraid) {
    return <Empty>home-gateway has no Unraid reading yet.</Empty>;
  }
  const { array } = unraid;
  const started = array.state.toLowerCase() === 'started';

  return (
    <div className="mx-auto max-w-[1600px] space-y-4 p-6">
      <PageHeader title="Unraid">
        <span title={absolute(unraid.recordedAt)}>recorded {ago(unraid.recordedAt)}</span>
      </PageHeader>
      <Card title="Array">
        <dl className="grid grid-cols-2 items-start gap-x-8 gap-y-4 p-4 md:grid-cols-[auto_minmax(0,2fr)_auto_auto_auto]">
          <Field label="State">
            <Pill health={started ? 'ready' : 'degraded'}>{array.state.toLowerCase()}</Pill>
          </Field>
          <Field label="Used">
            <Bar
              value={ratio(array.kilobytesUsed, array.kilobytesTotal)}
              label={`${bytes(kb(array.kilobytesUsed))} / ${bytes(kb(array.kilobytesTotal))}`}
            />
          </Field>
          <Field label="Free">
            <span className="font-mono text-sm">{bytes(kb(array.kilobytesFree))}</span>
          </Field>
          <Field label="Parity">
            <Pill
              health={
                array.parityRunning
                  ? 'progressing'
                  : (array.parityErrors ?? 0) > 0
                    ? 'degraded'
                    : 'ready'
              }
            >
              {array.parityRunning
                ? `checking ${array.parityProgress ?? 0}%`
                : array.parityStatus.toLowerCase()}
            </Pill>
          </Field>
          <Field label="Parity errors">
            <span
              className={cn('text-sm tabular-nums', (array.parityErrors ?? 0) > 0 && 'text-bad')}
            >
              {array.parityErrors ?? 0}
            </span>
          </Field>
        </dl>
      </Card>
      <Card title="Disks">
        <Table
          head={
            <>
              <Th>Disk</Th>
              <Th>Status</Th>
              <Th>Used</Th>
              <Th>Temp</Th>
              <Th>Errors</Th>
            </>
          }
        >
          {unraid.disks.map((disk) => (
            <tr key={disk.name}>
              <Td>
                <span className="font-medium">{disk.name}</span>
                <span className="ml-2 text-xs text-muted">{disk.kind}</span>
              </Td>
              <Td>
                <Pill health={diskHealth(disk)}>
                  {disk.spinning === false ? 'spun down' : diskLabel(disk.status)}
                </Pill>
              </Td>
              <Td>
                {disk.fsSizeKb ? (
                  <Bar
                    value={ratio(disk.fsUsedKb, disk.fsSizeKb)}
                    label={`${bytes(kb(disk.fsUsedKb))} / ${bytes(kb(disk.fsSizeKb))}`}
                  />
                ) : (
                  <span className="text-muted">—</span>
                )}
              </Td>
              <Td className={cn('tabular-nums', (disk.temperature ?? 0) >= 50 && 'text-warn')}>
                {disk.temperature != null ? `${disk.temperature}°C` : '—'}
              </Td>
              <Td className={cn('tabular-nums', (disk.errors ?? 0) > 0 && 'text-bad')}>
                {disk.errors ?? 0}
              </Td>
            </tr>
          ))}
        </Table>
      </Card>
    </div>
  );
}
