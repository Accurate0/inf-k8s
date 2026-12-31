import { Extension, type Editor, type Range } from '@tiptap/react';
import { PluginKey } from '@tiptap/pm/state';
import Suggestion, { type SuggestionKeyDownProps } from '@tiptap/suggestion';
import { fetchQuery, graphql } from 'relay-runtime';
import { environment } from '@/relay';
import type { suggestMentionQuery } from './__generated__/suggestMentionQuery.graphql';

export interface SuggestItem {
  id: string;
  label: string;
  hint?: string;
  group: string;
  run: (editor: Editor, range: Range) => void;
}

export interface SuggestState {
  items: SuggestItem[];
  rect: DOMRect | null;
  pick: (item: SuggestItem) => void;
}

export interface SuggestBridge {
  show: (state: SuggestState | null) => void;
  key: (event: KeyboardEvent) => boolean;
}

const block = (
  id: string,
  label: string,
  hint: string,
  run: (editor: Editor) => void,
): SuggestItem => ({
  id,
  label,
  hint,
  group: 'Blocks',
  run: (editor, range) => {
    editor.chain().focus().deleteRange(range).run();
    run(editor);
  },
});

const BLOCKS: SuggestItem[] = [
  block('h1', 'Heading 1', '#', (e) => e.chain().focus().toggleHeading({ level: 1 }).run()),
  block('h2', 'Heading 2', '##', (e) => e.chain().focus().toggleHeading({ level: 2 }).run()),
  block('h3', 'Heading 3', '###', (e) => e.chain().focus().toggleHeading({ level: 3 }).run()),
  block('bullets', 'Bulleted list', '-', (e) => e.chain().focus().toggleBulletList().run()),
  block('numbers', 'Numbered list', '1.', (e) => e.chain().focus().toggleOrderedList().run()),
  block('tasks', 'Checklist', '[ ]', (e) => e.chain().focus().toggleTaskList().run()),
  block('quote', 'Quote', '>', (e) => e.chain().focus().toggleBlockquote().run()),
  block('code', 'Code block', '```', (e) => e.chain().focus().toggleCodeBlock().run()),
  block('table', 'Table', '3×3', (e) =>
    e.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(),
  ),
  block('rule', 'Divider', '---', (e) => e.chain().focus().setHorizontalRule().run()),
];

const mentionQuery = graphql`
  query suggestMentionQuery($query: String!, $board: String) {
    tasksSearch(query: $query, filter: { board: $board }, first: 8) {
      edges {
        node {
          __typename
          ... on TasksTask {
            id
            ref
            title
          }
          ... on TasksPage {
            id
            path
            title
          }
        }
      }
    }
  }
`;

async function mentions(query: string, board: string | null): Promise<SuggestItem[]> {
  if (!query.trim()) {
    return [];
  }

  const data = await fetchQuery<suggestMentionQuery>(environment, mentionQuery, {
    query,
    board,
  }).toPromise();

  return (data?.tasksSearch?.edges ?? []).flatMap(({ node }): SuggestItem[] => {
    if (node.__typename === 'TasksPage') {
      return [
        {
          id: node.id,
          label: node.title,
          hint: node.path,
          group: 'Pages',
          run: (editor, range) =>
            editor
              .chain()
              .focus()
              .deleteRange(range)
              .insertContent([
                {
                  type: 'text',
                  text: node.title,
                  marks: [{ type: 'link', attrs: { href: `/pages/${node.path}` } }],
                },
                { type: 'text', text: ' ' },
              ])
              .run(),
        },
      ];
    }

    if (node.__typename === 'TasksTask') {
      return [
        {
          id: node.id,
          label: node.title,
          hint: node.ref,
          group: 'Tasks',
          run: (editor, range) =>
            editor.chain().focus().deleteRange(range).insertContent(`${node.ref} `).run(),
        },
      ];
    }

    return [];
  });
}

function plugin(
  editor: Editor,
  name: string,
  char: string,
  bridge: () => SuggestBridge | null,
  items: (query: string) => SuggestItem[] | Promise<SuggestItem[]>,
) {
  return Suggestion<SuggestItem, SuggestItem>({
    editor,
    char,
    pluginKey: new PluginKey(name),
    allowSpaces: char === '@',
    items: ({ query }) => items(query),
    command: ({ editor, range, props }) => props.run(editor, range),
    render: () => ({
      onStart: (props) =>
        bridge()?.show({
          items: props.items,
          rect: props.clientRect?.() ?? null,
          pick: (item) => props.command(item),
        }),
      onUpdate: (props) =>
        bridge()?.show({
          items: props.items,
          rect: props.clientRect?.() ?? null,
          pick: (item) => props.command(item),
        }),
      onKeyDown: ({ event }: SuggestionKeyDownProps) => bridge()?.key(event) ?? false,
      onExit: () => bridge()?.show(null),
    }),
  });
}

export const Suggest = Extension.create<{
  bridge: () => SuggestBridge | null;
  board: string | null;
}>({
  name: 'suggest',

  addOptions() {
    return { bridge: () => null, board: null };
  },

  addProseMirrorPlugins() {
    const { bridge, board } = this.options;
    return [
      plugin(this.editor, 'slash', '/', bridge, (query) =>
        BLOCKS.filter((item) =>
          `${item.label} ${item.id}`.toLowerCase().includes(query.toLowerCase()),
        ),
      ),
      plugin(this.editor, 'mention', '@', bridge, (query) => mentions(query, board)),
    ];
  },
});
