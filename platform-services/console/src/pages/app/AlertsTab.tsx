import { useEffect, useState } from 'react';
import { graphql, useLazyLoadQuery } from 'react-relay';
import { AlertsTable } from '@/components/Alerts';
import { Card, Empty, Tag } from '@/components/ui';
import type { AppData } from '../AppPage';
import type { AlertsTabQuery } from './__generated__/AlertsTabQuery.graphql';

const REFRESH_MS = 30_000;

export function AlertsTab({ app }: { app: AppData }) {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setTick((t) => t + 1), REFRESH_MS);
    return () => clearInterval(timer);
  }, []);

  const data = useLazyLoadQuery<AlertsTabQuery>(
    graphql`
      query AlertsTabQuery($name: String!) {
        fluxApp(name: $name) {
          alerts {
            ...Alerts_alerts
          }
        }
      }
    `,
    { name: app.name },
    { fetchKey: tick, fetchPolicy: 'store-and-network' },
  );

  const alerts = data.fluxApp?.alerts ?? [];

  if (alerts.length === 0) {
    return (
      <Card>
        <Empty>
          No alerts. Declare them with an <Tag>alerts</Tag> resource in app.yaml; platform alerts
          show here while they fire in the app's namespace.
        </Empty>
      </Card>
    );
  }

  return (
    <Card>
      <AlertsTable alerts={alerts} />
    </Card>
  );
}
