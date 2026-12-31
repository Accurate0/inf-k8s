import GithubSlugger from 'github-slugger';
import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router';

interface HtmlNode {
  type: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: HtmlNode[];
}

const HEADING = /^h[1-6]$/;

const textOf = (node: HtmlNode): string =>
  node.type === 'text' ? (node.value ?? '') : (node.children ?? []).map(textOf).join('');

export const rehypeHeadingIds = () => (tree: HtmlNode) => {
  const slugger = new GithubSlugger();

  const visit = (node: HtmlNode) => {
    if (node.tagName && HEADING.test(node.tagName)) {
      node.properties = { id: slugger.slug(textOf(node)), ...node.properties };
      return;
    }
    node.children?.forEach(visit);
  };

  visit(tree);
};

function fragment(hash: string) {
  try {
    return decodeURIComponent(hash.slice(1));
  } catch {
    return hash.slice(1);
  }
}

export function useScrollToHash(enabled: boolean, content: string) {
  const { hash, key } = useLocation();
  const scrolled = useRef<string | null>(null);

  useEffect(() => {
    const target = `${key}${hash}`;
    if (!enabled || !hash || scrolled.current === target) {
      return;
    }

    const heading = document.getElementById(fragment(hash));
    if (heading) {
      heading.scrollIntoView();
      scrolled.current = target;
    }
  }, [enabled, content, hash, key]);
}
