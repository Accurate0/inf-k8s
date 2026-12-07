import { fs } from '@ortzi/host';
import { UsageError } from '@ortzi/kit';
import { parse } from 'yaml';
import {
  type App,
  appFiles,
  imageValuesPath,
  renderImageValues,
  needsKustomization,
  type Listener,
  type PlatformExport,
  sourcesOf,
  validateManifestSources,
  type Target,
  validate,
  withGatewayAccess,
  validateIngress,
  validateResources,
  type World,
} from '../render/render';

export const LOCATIONS = ['projects', 'platform-services', 'selfhosted'];
export const VERSIONS = 'platform/versions.yaml';
export const APPS_BUNDLE = 'platform/apps.yaml';

export const inK8sRepo = () => fs.exists(APPS_BUNDLE);
const PLATFORM_EXPORTS = 'platform/exports';
const GATEWAYS = 'kubernetes/envoy-gateway-system/envoy-gateway/config';

const platformExports = (): PlatformExport[] =>
  fs
    .readDir(PLATFORM_EXPORTS)
    .filter((entry) => !entry.dir && entry.name.endsWith('.yaml'))
    .flatMap((entry) => parse(fs.readText(`${PLATFORM_EXPORTS}/${entry.name}`)).exports);

const gatewayListeners = (): Listener[] =>
  fs
    .readDir(GATEWAYS)
    .filter((entry) => entry.dir && fs.exists(`${GATEWAYS}/${entry.name}/gateway.yaml`))
    .flatMap((entry) => {
      const gateway = parse(fs.readText(`${GATEWAYS}/${entry.name}/gateway.yaml`));
      return gateway.spec.listeners.map((listener: Record<string, any>) => ({
        gateway: gateway.metadata.name,
        name: listener.name,
        protocol: listener.protocol,
        hostname: listener.hostname,
        labels: listener.allowedRoutes?.namespaces?.selector?.matchLabels,
      }));
    });

export function requireApp(name: string | undefined, command: string): string {
  if (!name) {
    throw new UsageError(`usage: ortzi app ${command} <app>`);
  }
  return name;
}

const readValues = (path: string): Record<string, unknown> =>
  fs.exists(path) ? (parse(fs.readText(path)) ?? {}) : {};

// Image values are themselves rendered, so plan against what render would write: a new
// app has no file yet, and a changed pin hasn't landed on disk.
export const worldOf = (apps: App[]): World => {
  const rendered = new Map(
    apps.filter((app) => app.workloads).map((app) => [imageValuesPath(app), app]),
  );
  return {
    platform: platformExports(),
    apps,
    readValues: (path) => {
      const app = rendered.get(path);
      if (!app) {
        return readValues(path);
      }
      const current = fs.exists(path) ? fs.readText(path) : undefined;
      return parse(renderImageValues(app, current)) ?? {};
    },
  };
};

export const appPaths = () =>
  LOCATIONS.flatMap((location) =>
    fs
      .readDir(location)
      .filter((entry) => entry.dir)
      .map((entry) => `${location}/${entry.name}/app.yaml`)
      .filter((path) => fs.exists(path)),
  );

export function discover(): { app: App; target: Target }[] {
  const found = [];
  for (const location of LOCATIONS) {
    for (const entry of fs.readDir(location)) {
      if (!entry.dir) {
        continue;
      }
      const path = `${location}/${entry.name}/app.yaml`;
      if (!fs.exists(path)) {
        continue;
      }
      const app = validate(parse(fs.readText(path)), path);
      if (app.name !== entry.name) {
        throw new Error(`${path}: name must match its directory`);
      }

      const target = {
        location,
        hasManifests: fs.exists(`${location}/${entry.name}/manifests/kustomization.yaml`),
      };
      const hasRootKustomization = fs.exists(`${location}/${entry.name}/kustomization.yaml`);
      validateManifestSources(app, { hasManifests: target.hasManifests, hasRootKustomization });

      for (const file of appFiles(app, target)) {
        if (!fs.exists(file)) {
          throw new Error(`${path}: no file named ${file}`);
        }
      }

      found.push({ app, target });
    }
  }

  validateIngress(found.map(({ app }) => app));

  const external = found.filter(
    ({ app, target }) =>
      sourcesOf(app, 'helm').length ||
      target.hasManifests ||
      (sourcesOf(app, 'manifests').length && !needsKustomization(app)),
  );
  validateResources({
    platform: platformExports(),
    apps: found.map(({ app }) => app),
    external: new Set(external.map(({ app }) => app.name)),
  });

  const apps = withGatewayAccess(
    found.map(({ app }) => app),
    gatewayListeners(),
  );

  return found.map((entry, index) => ({ ...entry, app: apps[index] }));
}

export function loadApp(name: string | undefined, command: string) {
  const app = requireApp(name, command);
  const apps = discover().map(({ app }) => app);
  const found = apps.find((candidate) => candidate.name === app);
  if (!found) {
    throw new Error(`no app named ${app}`);
  }
  return { app: found, world: worldOf(apps) };
}
