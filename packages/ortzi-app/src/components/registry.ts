import type {
  ResourceProvider,
  ResourceType,
  SourceProvider,
  SourceType,
} from '../core/provider.ts';
import { config } from './config/config.ts';
import { secret } from './secret/secret.ts';
import { database } from './database/database.ts';
import { cache } from './cache/cache.ts';
import { bucket } from './bucket/bucket.ts';
import { volume } from './volume/volume.ts';
import { serviceAccount } from './service-account/service-account.ts';
import { app } from './app/app.ts';
import { platform } from './platform/platform.ts';
import { supergraph } from './graph/supergraph.ts';
import { subgraph } from './graph/subgraph.ts';
import { route } from './route/route.ts';
import { oidc } from './oidc/oidc.ts';
import { metrics } from './metrics/metrics.ts';
import { dashboard } from './dashboard/dashboard.ts';
import { alerts } from './alerts/alerts.ts';
import { slo } from './slo/slo.ts';
import { helm } from '../sources/helm.ts';
import { git } from '../sources/git.ts';
import { artifact } from '../sources/artifact.ts';
import { manifests } from '../sources/manifests.ts';

// Order is the order `ortzi app fmt` sorts resources in.
export const RESOURCES = [
  config,
  secret,
  database,
  cache,
  bucket,
  volume,
  serviceAccount,
  app,
  platform,
  supergraph,
  subgraph,
  route,
  oidc,
  metrics,
  dashboard,
  alerts,
  slo,
] as ResourceProvider[];

export const SOURCES = [helm, git, artifact, manifests] as SourceProvider[];

export const resourceProvider = <T extends ResourceType>(type: T) =>
  RESOURCES.find((provider) => provider.type === type) as ResourceProvider<T>;

export const sourceProvider = <T extends SourceType>(type: T) =>
  SOURCES.find((provider) => provider.type === type) as SourceProvider<T>;

export const isValueResource = (type: ResourceType) => resourceProvider(type)?.ref === 'value';
