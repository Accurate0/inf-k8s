import { fs, httpSend, pullConfig, type Run, runAll } from '@ortzi/host';
import { harborProjects, type HelmTemplate, helmTemplates, type Plan } from './plan';

export interface RenderedOutput {
  content: string;
  plan: Plan;
}

const SCHEMA_BASE = 'https://k8s-schemas.anurag.sh';
const CACHE_ROOT = '.cache/kubeconform';
const MANIFEST_ROOTS = ['platform-services', 'projects', 'selfhosted', 'kubernetes'];
const SKIPPED_DIRS = new Set(['node_modules', 'target', 'dist', '.git']);
const INPUT_ROOT = '.cache/kubeconform-input';
const CHART_CACHE = '.cache/helm-charts';
const PULLED = '.pulled';
const KUBECONFORM_WORKERS = 8;

interface Check {
  where: string;
  failures: string[];
  documents?: string;
  flags?: string[];
}

interface Resource {
  filename: string;
  kind: string;
  name: string;
  status: string;
  msg: string;
}

function schemaVersion(): string | undefined {
  try {
    const response = httpSend({ url: `${SCHEMA_BASE}/version.json`, timeoutMs: 5000 });
    return response.status === 200 ? response.body.match(/[0-9a-f]{64}/)?.[0] : undefined;
  } catch {
    return undefined;
  }
}

function schemaCache(): string {
  const version = schemaVersion();

  fs.mkdir(CACHE_ROOT);
  const cached = fs
    .readDir(CACHE_ROOT)
    .filter((entry) => entry.dir)
    .map((entry) => entry.name);
  const current = version ?? cached[0] ?? 'unversioned';
  for (const old of cached) {
    if (old !== current) {
      fs.remove(`${CACHE_ROOT}/${old}`);
    }
  }

  fs.mkdir(`${CACHE_ROOT}/${current}`);
  return `${CACHE_ROOT}/${current}`;
}

function walk(dir: string, visit: (dir: string, file: string) => void) {
  for (const entry of fs.readDir(dir)) {
    if (!entry.dir) {
      visit(dir, entry.name);
    } else if (!SKIPPED_DIRS.has(entry.name)) {
      walk(`${dir}/${entry.name}`, visit);
    }
  }
}

const chartDir = (location: string[]) =>
  `${CHART_CACHE}/${location.join(' ').replace(/[^\w.-]+/g, '_')}`;

// remote charts are pinned by version, so pull each once and template the local copy
function cachedCharts(templates: HelmTemplate[], env: Record<string, string>, prune: boolean) {
  const piped = { stdout: 'piped', stderr: 'piped', check: false } as const;
  const remotes = new Map(
    templates.flatMap(({ remote }) => (remote ? [[chartDir(remote), remote] as const] : [])),
  );

  // only a full render knows every chart in use; CI restores older caches, so drop old versions
  if (prune && fs.exists(CHART_CACHE)) {
    for (const { name } of fs.readDir(CHART_CACHE)) {
      if (!remotes.has(`${CHART_CACHE}/${name}`)) {
        fs.remove(`${CHART_CACHE}/${name}`);
      }
    }
  }

  const missing = [...remotes].filter(([dir]) => !fs.exists(`${dir}/${PULLED}`));
  for (const [dir] of missing) {
    if (fs.exists(dir)) {
      fs.remove(dir);
    }
    fs.mkdir(dir);
  }

  const pulls = runAll(
    missing.map(([dir, location]) => ({
      program: 'helm',
      args: ['pull', ...location, '--destination', dir],
      options: { ...piped, env },
    })),
  );
  for (const [i, [dir]] of missing.entries()) {
    if (pulls[i]!.ok) {
      fs.write(`${dir}/${PULLED}`, '');
    }
  }

  const charts = new Map<HelmTemplate, string>();
  for (const template of templates) {
    const dir = template.remote && chartDir(template.remote);
    if (!dir || !fs.exists(`${dir}/${PULLED}`)) {
      continue;
    }
    const archive = fs.readDir(dir).find(({ name }) => name.endsWith('.tgz'));
    if (archive) {
      charts.set(template, `${dir}/${archive.name}`);
    }
  }
  return charts;
}

// one kubeconform per flag set, so schemas load once instead of once per app
function validateAll(checks: Check[], kubeconform: (dir: string, flags: string[]) => Run) {
  if (fs.exists(INPUT_ROOT)) {
    fs.remove(INPUT_ROOT);
  }

  const groups = new Map<string, { dir: string; flags: string[]; files: Map<string, Check> }>();
  for (const [index, check] of checks.entries()) {
    if (check.documents === undefined) {
      continue;
    }

    const flags = check.flags ?? [];
    const key = flags.join(' ');
    let group = groups.get(key);
    if (!group) {
      group = { dir: `${INPUT_ROOT}/${groups.size}`, flags, files: new Map() };
      groups.set(key, group);
      fs.mkdir(group.dir);
    }

    const file = `${group.dir}/${index}.yaml`;
    fs.write(file, check.documents);
    group.files.set(file, check);
  }

  const runs = [...groups.values()];
  const outputs = runAll(runs.map(({ dir, flags }) => kubeconform(dir, flags)));
  for (const [i, { files }] of runs.entries()) {
    const output = outputs[i]!;
    let resources: Resource[] = [];
    try {
      resources = (JSON.parse(output.stdout) as { resources?: Resource[] }).resources ?? [];
    } catch {
      // not json: kubeconform failed before validating anything
    }

    const failed = new Map<Check, string[]>();
    for (const { filename, kind, name, status, msg } of resources) {
      const check = files.get(filename);
      if (!check || (status !== 'statusInvalid' && status !== 'statusError')) {
        continue;
      }
      const what = [kind, name].filter(Boolean).join(' ');
      const line = `${what ? `${what} ` : ''}${status === 'statusInvalid' ? 'is invalid' : 'failed validation'}: ${msg}`;
      failed.set(check, [...(failed.get(check) ?? []), line]);
    }

    if (!output.ok && !failed.size) {
      for (const check of files.values()) {
        check.failures.push(`${check.where}: kubeconform\n${output.stdout}${output.stderr}`);
      }
    }
    for (const [check, lines] of failed) {
      check.failures.push(`${check.where}\n${lines.join('\n')}`);
    }
  }

  if (fs.exists(INPUT_ROOT)) {
    fs.remove(INPUT_ROOT);
  }
}

export function validateManifests(
  generated: Map<string, RenderedOutput>,
  selected: (path: string) => boolean = () => true,
): string[] {
  const piped = { stdout: 'piped', stderr: 'piped', check: false } as const;

  const apps = new Map<Plan, string[]>();
  const wanted = new Set<Plan>();
  for (const [path, { content, plan }] of generated) {
    apps.set(plan, [...(apps.get(plan) ?? []), content]);
    if (selected(path)) {
      wanted.add(plan);
    }
  }

  const selectedApps = [...apps]
    .filter(([plan]) => wanted.has(plan))
    .map(([plan, contents]) => ({ plan, contents, templates: helmTemplates(plan) }));

  const projects = harborProjects(selectedApps.map(({ plan }) => plan));
  let helmEnv: Record<string, string> = {};
  if (projects.length) {
    try {
      helmEnv = { HELM_REGISTRY_CONFIG: pullConfig(projects) };
    } catch (error) {
      return [`registry: could not get pull access to ${projects.join(', ')}: ${error}`];
    }
  }

  const kustomizations: string[] = [];
  for (const root of MANIFEST_ROOTS) {
    walk(root, (dir, file) => {
      if (!selected(dir)) {
        return;
      }
      if (file === 'kustomization.yaml' || file === 'kustomization.yml') {
        kustomizations.push(dir);
      }
    });
  }

  const charts = cachedCharts(
    selectedApps.flatMap(({ templates }) => templates),
    helmEnv,
    wanted.size === apps.size,
  );
  const builds = runAll([
    ...selectedApps.flatMap(({ templates }) =>
      templates.map((template) => {
        const chart = charts.get(template);
        const { args, remote = [] } = template;
        return {
          program: 'helm',
          args: chart ? ['template', args[1]!, chart, ...args.slice(2 + remote.length)] : args,
          options: { ...piped, stdin: template.values, env: helmEnv },
        };
      }),
    ),
    ...kustomizations.map((dir) => ({
      program: 'kustomize',
      args: ['build', dir],
      options: piped,
    })),
  ]);

  const cache = selectedApps.length || kustomizations.length ? schemaCache() : '';
  const kubeconform = (dir: string, flags: string[]): Run => ({
    program: 'kubeconform',
    args: [
      '-strict',
      '-ignore-missing-schemas',
      '-cache',
      cache,
      '-schema-location',
      `${SCHEMA_BASE}/{{.Group}}/{{.ResourceKind}}_{{.ResourceAPIVersion}}.json`,
      '-schema-location',
      'default',
      '-n',
      String(KUBECONFORM_WORKERS),
      '-output',
      'json',
      ...flags,
      dir,
    ],
    options: piped,
  });

  let next = 0;
  const appChecks = selectedApps.map(({ plan, contents, templates }): Check => {
    const failures: string[] = [];
    const documents = [...contents];
    for (const template of templates) {
      const output = builds[next++]!;
      if (output.ok) {
        documents.push(output.stdout);
        continue;
      }

      failures.push(`${plan.name}: helm ${template.args[2]}\n${output.stderr}`);
      if (charts.has(template)) {
        fs.remove(chartDir(template.remote!));
      }
    }
    return { where: plan.name, failures, documents: documents.join('\n---\n') };
  });

  const kustomizeChecks = kustomizations.map((dir): Check => {
    const output = builds[next++]!;
    if (!output.ok) {
      return { where: dir, failures: [`${dir}: kustomize\n${output.stderr}`] };
    }

    const flagsPath = `${dir}/.kubeconform-flags`;
    const flags = fs.exists(flagsPath) ? fs.readText(flagsPath).split(/\s+/).filter(Boolean) : [];
    return { where: dir, failures: [], documents: output.stdout, flags };
  });

  const checks = [...appChecks, ...kustomizeChecks];
  validateAll(checks, kubeconform);

  const report = (heading: string, group: Check[]) => {
    console.error(heading);
    for (const { where, failures } of group) {
      console.error(`  ${failures.length ? '✗' : '✓'} ${where}`);
    }
  };
  report(`validating ${appChecks.length} apps`, appChecks);
  report(`validating ${kustomizeChecks.length} kustomizations`, kustomizeChecks);

  return checks.flatMap(({ failures }) => failures);
}
