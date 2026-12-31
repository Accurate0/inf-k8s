import { Link2 } from 'lucide-react';
import { useMemo, type ReactNode } from 'react';
import Markdown, { type Components } from 'react-markdown';
import { graphql, useLazyLoadQuery } from 'react-relay';
import remarkGfm from 'remark-gfm';
import { Link } from 'react-router';
import { rehypeHeadingIds, useScrollToHash } from '@/lib/anchors';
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

function Heading({
  as: Tag,
  id,
  children,
}: {
  as: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
  id?: string;
  children?: ReactNode;
}) {
  if (!id) {
    return <Tag>{children}</Tag>;
  }

  return (
    <Tag id={id} className="group scroll-mt-4">
      {children}
      <Link
        to={`#${id}`}
        aria-label="Link to this heading"
        title="Copy link"
        onClick={() => {
          const url = new URL(window.location.href);
          url.hash = id;
          void navigator.clipboard.writeText(url.href);
        }}
        className="ml-1.5 inline-block align-middle opacity-0 group-hover:opacity-60 focus-visible:opacity-60"
      >
        <Link2 className="size-3.5" />
      </Link>
    </Tag>
  );
}

const components: Components = {
  h1: ({ id, children }) => (
    <Heading as="h1" id={id}>
      {children}
    </Heading>
  ),
  h2: ({ id, children }) => (
    <Heading as="h2" id={id}>
      {children}
    </Heading>
  ),
  h3: ({ id, children }) => (
    <Heading as="h3" id={id}>
      {children}
    </Heading>
  ),
  h4: ({ id, children }) => (
    <Heading as="h4" id={id}>
      {children}
    </Heading>
  ),
  h5: ({ id, children }) => (
    <Heading as="h5" id={id}>
      {children}
    </Heading>
  ),
  h6: ({ id, children }) => (
    <Heading as="h6" id={id}>
      {children}
    </Heading>
  ),
  a: ({ href, children }) =>
    href?.startsWith('/') || href?.startsWith('#') ? (
      <Link to={href}>{children}</Link>
    ) : (
      <a href={href} target="_blank" rel="noreferrer">
        {children}
      </a>
    ),
};

export function Prose({
  text,
  className,
  anchors = false,
}: {
  text: string;
  className?: string;
  anchors?: boolean;
}) {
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

  useScrollToHash(anchors, text);

  return (
    <div className={cn(PROSE, className)}>
      <Markdown
        remarkPlugins={plugins}
        rehypePlugins={anchors ? [rehypeHeadingIds] : []}
        components={components}
      >
        {text}
      </Markdown>
    </div>
  );
}
