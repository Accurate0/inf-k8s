import { useEffect, useState } from 'react';
import { graphql, useLazyLoadQuery } from 'react-relay';
import { BudgetChart } from '@/components/BudgetChart';
import { Card, Empty, Stat, Tag } from '@/components/ui';
import { cn } from '@/lib/cn';
import type { AppData } from '../AppPage';
import type { SlosTabQuery, SlosTabQuery$data } from './__generated__/SlosTabQuery.graphql';

const REFRESH_MS = 30_000;

type Slo = NonNullable<NonNullable<SlosTabQuery$data['fluxApp']>['slos']>[number];

const percent = (value: number | null | undefined, digits = 2) =>
  value == null ? '—' : `${(value * 100).toFixed(digits)}%`;

const burn = (value: number | null | undefined) => (value == null ? '—' : `${value.toFixed(2)}×`);

function BudgetBar({ remaining }: { remaining: number | null | undefined }) {
  if (remaining == null) {
    return <div className="h-1.5 rounded-full bg-subtle" />;
  }

  const width = Math.max(0, Math.min(1, remaining)) * 100;

  return (
    <div className="h-1.5 overflow-hidden rounded-full bg-subtle">
      <div
        className={cn(
          'h-full rounded-full',
          remaining <= 0 ? 'bg-bad' : remaining < 0.25 ? 'bg-warn' : 'bg-ok',
        )}
        style={{ width: `${width}%` }}
      />
    </div>
  );
}

function SloCard({ slo }: { slo: Slo }) {
  const spent = slo.budgetRemaining != null && slo.budgetRemaining <= 0;

  return (
    <Card
      title={slo.name}
      actions={
        <>
          <Tag>{slo.target}%</Tag>
          <Tag>{slo.window}</Tag>
        </>
      }
    >
      <div className="space-y-4 px-4 py-3">
        <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Stat label="Budget left" bad={spent}>
            {percent(slo.budgetRemaining, 1)}
          </Stat>
          <Stat label={`Errors over ${slo.window}`}>{percent(slo.errorRatio, 3)}</Stat>
          <Stat label="Burn 1h" bad={(slo.burnRate1h ?? 0) > 1}>
            {burn(slo.burnRate1h)}
          </Stat>
          <Stat label="Burn 6h" bad={(slo.burnRate6h ?? 0) > 1}>
            {burn(slo.burnRate6h)}
          </Stat>
        </dl>

        <BudgetBar remaining={slo.budgetRemaining} />

        {slo.errorRatio == null ? (
          <p className="text-xs text-muted">No traffic over the window yet.</p>
        ) : null}

        <BudgetChart
          points={slo.history}
          label={`Budget left, last ${slo.window}`}
          format={(n) => percent(n, 0)}
        />
      </div>
    </Card>
  );
}

export function SlosTab({ app }: { app: AppData }) {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setTick((t) => t + 1), REFRESH_MS);
    return () => clearInterval(timer);
  }, []);

  const data = useLazyLoadQuery<SlosTabQuery>(
    graphql`
      query SlosTabQuery($name: String!) {
        fluxApp(name: $name) {
          slos {
            name
            namespace
            target
            window
            errorRatio
            budgetRemaining
            burnRate1h
            burnRate6h
            history {
              at
              value
            }
          }
        }
      }
    `,
    { name: app.name },
    { fetchKey: tick, fetchPolicy: 'store-and-network' },
  );

  const slos = data.fluxApp?.slos ?? [];

  if (slos.length === 0) {
    return (
      <Card>
        <Empty>
          No SLOs. Declare them with an <Tag>slo</Tag> resource in app.yaml; they show here once
          their recording rules first evaluate.
        </Empty>
      </Card>
    );
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {slos.map((slo) => (
        <SloCard key={`${slo.namespace}/${slo.name}`} slo={slo} />
      ))}
    </div>
  );
}
