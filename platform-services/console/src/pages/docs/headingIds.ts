import { Extension } from '@tiptap/react';
import type { Node } from '@tiptap/pm/model';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import GithubSlugger from 'github-slugger';

const key = new PluginKey<DecorationSet>('headingIds');

function decorate(doc: Node) {
  const slugger = new GithubSlugger();
  const decorations: Decoration[] = [];

  doc.descendants((node, pos) => {
    if (node.type.name === 'heading') {
      decorations.push(
        Decoration.node(pos, pos + node.nodeSize, { id: slugger.slug(node.textContent) }),
      );
    }
    return !node.isTextblock;
  });

  return DecorationSet.create(doc, decorations);
}

export const HeadingIds = Extension.create({
  name: 'headingIds',

  addProseMirrorPlugins() {
    return [
      new Plugin<DecorationSet>({
        key,
        state: {
          init: (_, { doc }) => decorate(doc),
          apply: (tr, current) => (tr.docChanged ? decorate(tr.doc) : current),
        },
        props: {
          decorations: (state) => key.getState(state),
        },
      }),
    ];
  },
});
