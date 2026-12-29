import type { LinkKind } from './tables.ts';

const REPO = /^[\w.-]+\/[\w.-]+$/;

export const isRepo = (value: string) => REPO.test(value);

export function resolveLink(
  kind: LinkKind,
  ref: string,
  url: string | null | undefined,
  repo: string | null,
  forgejo: string,
): { ref: string; url: string | null } {
  if (url) {
    return { ref, url };
  }

  const base = forgejo.replace(/\/+$/, '');
  switch (kind) {
    case 'repo':
      return { ref, url: isRepo(ref) ? `${base}/${ref}` : null };
    case 'commit': {
      const sha = /^(?:([\w.-]+\/[\w.-]+)@)?([0-9a-f]{7,40})$/i.exec(ref);
      const owner = sha?.[1] ?? repo;
      return sha && owner
        ? { ref: `${owner}@${sha[2]}`, url: `${base}/${owner}/commit/${sha[2]}` }
        : { ref, url: null };
    }
    case 'pr': {
      const pull = /^(?:([\w.-]+\/[\w.-]+))?#?(\d+)$/.exec(ref);
      const owner = pull?.[1] ?? repo;
      return pull && owner
        ? { ref: `${owner}#${pull[2]}`, url: `${base}/${owner}/pulls/${pull[2]}` }
        : { ref, url: null };
    }
    case 'run': {
      const run = /^(?:([\w.-]+\/[\w.-]+)@)?(\d+)$/.exec(ref);
      const owner = run?.[1] ?? repo;
      return run && owner
        ? { ref: `${owner}@${run[2]}`, url: `${base}/${owner}/actions/runs/${run[2]}` }
        : { ref, url: null };
    }
    case 'branch': {
      const branch = /^(?:([\w.-]+\/[\w.-]+):)?(.+)$/.exec(ref);
      const owner = branch?.[1] ?? repo;
      return branch && owner
        ? {
            ref: branch[1] ? ref : branch[2]!,
            url: `${base}/${owner}/src/branch/${branch[2]!.split('/').map(encodeURIComponent).join('/')}`,
          }
        : { ref, url: null };
    }
    default:
      return { ref, url: null };
  }
}

export function forgejoTarget(link: {
  kind: LinkKind;
  ref: string;
}): { kind: LinkKind; repo: string; value: string } | null {
  const patterns: Partial<Record<LinkKind, RegExp>> = {
    repo: /^([\w.-]+\/[\w.-]+)$/,
    commit: /^([\w.-]+\/[\w.-]+)@([0-9a-f]{7,40})$/i,
    pr: /^([\w.-]+\/[\w.-]+)#(\d+)$/,
    run: /^([\w.-]+\/[\w.-]+)@(\d+)$/,
  };
  const match = patterns[link.kind]?.exec(link.ref);
  if (!match) {
    return null;
  }
  return { kind: link.kind, repo: match[1]!, value: match[2] ?? match[1]! };
}
