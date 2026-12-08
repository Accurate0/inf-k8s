import { run as exec } from '@ortzi/host';
import { fetchText, graphql } from '@ortzi/kit';

export const REPOSITORY = 'anurag/k8s';
export const WORKFLOW = 'app-k8s-schemas-publish.yaml';
const VERSION_URL = 'https://k8s-schemas.anurag.sh/version.json';
const ACTIVE = ['waiting', 'running', 'blocked'];

export interface Job {
  name: string;
  status: string;
  logTail?: string | null;
}

export interface Run {
  id: string;
  number: number;
  status: string;
  title: string;
  startedAt?: string | null;
  stoppedAt?: string | null;
  url: string;
  jobs?: Job[] | null;
}

const RUN_FIELDS = 'id number status title startedAt stoppedAt url';

export const isActive = (run: Run) => ACTIVE.includes(run.status);

export function listRuns(limit: number): Run[] {
  const data = graphql<{ forgejoWorkflowRuns: Run[] | null }>(
    `query ($repository: String!, $workflow: String!, $limit: Int!) {
      forgejoWorkflowRuns(repository: $repository, workflow: $workflow, limit: $limit) { ${RUN_FIELDS} }
    }`,
    { repository: REPOSITORY, workflow: WORKFLOW, limit },
  );
  return data.forgejoWorkflowRuns ?? [];
}

export function startRun(): Run {
  const data = graphql<{ forgejoWorkflowRun: Run | null }>(
    `mutation ($repository: String!, $workflow: String!) {
      forgejoWorkflowRun(repository: $repository, workflow: $workflow) { ${RUN_FIELDS} }
    }`,
    { repository: REPOSITORY, workflow: WORKFLOW },
  );
  if (!data.forgejoWorkflowRun) {
    throw new Error(`dispatching ${WORKFLOW} returned no run`);
  }
  return data.forgejoWorkflowRun;
}

export function getRun(id: string, logLines?: number): Run | undefined {
  const withLogs = logLines !== undefined;
  const params = withLogs ? '$id: ID!, $lines: Int!' : '$id: ID!';
  const jobs = withLogs ? 'jobs { name status logTail(lines: $lines) }' : '';

  const data = graphql<{ node: Run | null }>(
    `query (${params}) {
      node(id: $id) { ... on ForgejoWorkflowRun { ${RUN_FIELDS} ${jobs} } }
    }`,
    withLogs ? { id, lines: logLines } : { id },
  );
  return data.node ?? undefined;
}

export function followRun(run: Run, deadline: number): Run {
  let current = run;
  let status = run.status;
  while (isActive(current) && Date.now() < deadline) {
    exec('sleep', ['10']);
    current = getRun(run.id) ?? current;
    if (current.status !== status) {
      status = current.status;
      console.log(`#${current.number} ${status}`);
    }
  }
  return current;
}

export function publishedVersion(): string {
  const text = fetchText(VERSION_URL, { timeoutSeconds: 10 });
  if (text === undefined) {
    return 'unknown';
  }

  try {
    const parsed = JSON.parse(text);
    return String(parsed.version ?? parsed.sha256 ?? text.trim());
  } catch {
    return text.trim();
  }
}
