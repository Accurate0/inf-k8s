import { columns } from '@ortzi/kit';
import {
  appDatabases,
  appMetrics,
  appOidc,
  appRoutes,
  appSecrets,
  appWorkloads,
} from '../render/render';
import { discover } from '../repo/discover';

const count = (block?: object) => {
  const size = block ? Object.keys(block).length : 0;
  return size ? String(size) : '-';
};

export function list(): number {
  const rows = discover().map(({ app, target }) => [
    app.name,
    target.location,
    count(appWorkloads(app)),
    count(appRoutes(app)),
    count(appOidc(app)),
    count(appDatabases(app)),
    count(appSecrets(app)),
    String(appMetrics(app).length || '-'),
    app.network.ingress.join(',') || '-',
  ]);

  console.log(
    columns(
      [
        'APP',
        'LOCATION',
        'WORKLOADS',
        'ROUTES',
        'OIDC',
        'DATABASES',
        'SECRETS',
        'METRICS',
        'INGRESS',
      ],
      rows,
    ),
  );

  return 0;
}
