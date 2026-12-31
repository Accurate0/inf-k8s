import { useMemo } from 'react';
import Markdown, { type Components } from 'react-markdown';
import { graphql, useLazyLoadQuery } from 'react-relay';
import remarkGfm from 'remark-gfm';
import { Link } from 'react-router';
import { cn } from '@/lib/cn';
import { PROSE } from '@/lib/prose';
import type { ProseBoardsQuery } from './__generated__/ProseBoardsQuery.graphql';

interface MdNode {
  type: string;
  value?: string;
  url?: string;
  children?: MdNode[];
}

const REF = /(?<![a-z0-9/-])(([a-z][a-z0-9]*)-\d+)(?![a-z0-9-])/gi;

const SKIP = new Set(['link', 'linkReference', 'inlineCode', 'code', 'definition']);

function linkRefs(node: MdNode, boards: ReadonlySet<string>) {
  if (!node.children || SKIP.has(node.type)) {
    return;
  }

  node.children = node.children.flatMap((child) => {
    if (child.type !== 'text' || !child.value) {
      linkRefs(child, boards);
      return [child];
    }

    const parts: MdNode[] = [];
    let at = 0;
    for (const match of child.value.matchAll(REF)) {
      const ref = match[1]!;
      if (!boards.has(match[2]!.toLowerCase())) {
        continue;
      }
      if (match.index > at) {
        parts.push({ type: 'text', value: child.value.slice(at, match.index) });
      }
      parts.push({
        type: 'link',
        url: `/tasks/${ref.toLowerCase()}`,
        children: [{ type: 'text', value: ref }],
      });
      at = match.index + ref.length;
    }
    if (!parts.length) {
      return [child];
    }
    if (at < child.value.length) {
      parts.push({ type: 'text', value: child.value.slice(at) });
    }
    return parts;
  });
}

const remarkTaskRefs = (boards: ReadonlySet<string>) => () => (tree: MdNode) =>
  linkRefs(tree, boards);

const components: Components = {
  a: ({ href, children }) =>
    href?.startsWith('/') ? (
      <Link to={href}>{children}</Link>
    ) : (
      <a href={href} target="_blank" rel="noreferrer">
        {children}
      </a>
    ),
};

export function Prose({ text, className }: { text: string; className?: string }) {
  const data = useLazyLoadQuery<ProseBoardsQuery>(
    graphql`
      query ProseBoardsQuery {
        tasksBoards {
          key
        }
      }
    `,
    {},
    { fetchPolicy: 'store-or-network' },
  );
  const plugins = useMemo(
    () => [remarkGfm, remarkTaskRefs(new Set((data.tasksBoards ?? []).map((b) => b.key)))],
    [data.tasksBoards],
  );

  return (
    <div className={cn(PROSE, className)}>
      <Markdown remarkPlugins={plugins} components={components}>
        {text}
      </Markdown>
    </div>
  );
}
