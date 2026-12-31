import { CodeBlockLowlight } from '@tiptap/extension-code-block-lowlight';
import { TaskItem, TaskList } from '@tiptap/extension-list';
import { TableKit } from '@tiptap/extension-table';
import { Placeholder } from '@tiptap/extensions';
import { Markdown } from '@tiptap/markdown';
import {
  EditorContent,
  useEditor,
  useEditorState,
  type Editor as TiptapEditor,
} from '@tiptap/react';
import { StarterKit } from '@tiptap/starter-kit';
import { common, createLowlight } from 'lowlight';
import {
  Bold,
  Code,
  Heading2,
  Heading3,
  Italic,
  Link2,
  List,
  ListChecks,
  ListOrdered,
  Quote,
  SquareCode,
  Strikethrough,
  Table,
  type LucideIcon,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useMutation } from 'react-relay';
import { fetchQuery, graphql } from 'relay-runtime';
import { Diff } from '@/components/Diff';
import { PROSE } from '@/lib/prose';
import { Button } from '@/components/ui';
import { cn } from '@/lib/cn';
import { ago } from '@/lib/format';
import { toast } from '@/lib/toast';
import { environment } from '@/relay';
import { inputClass } from '../flags/flags';
import type { EditorLatestQuery } from './__generated__/EditorLatestQuery.graphql';
import type { EditorSaveMutation } from './__generated__/EditorSaveMutation.graphql';
import { HeadingIds } from './headingIds';
import { draftKey, isConflict, readDraft, type Draft } from './page';
import { Suggest, type SuggestBridge, type SuggestItem, type SuggestState } from './suggest';

const lowlight = createLowlight(common);

class Holder {
  #value: SuggestBridge | null = null;

  get() {
    return this.#value;
  }

  set(value: SuggestBridge) {
    this.#value = value;
  }
}

const save = graphql`
  mutation EditorSaveMutation($input: TasksUpdatePageInput!) {
    tasksUpdatePage(input: $input) {
      id
      slug
      path
      title
      body
      version
      updatedBy
      updatedAt
    }
  }
`;

const latest = graphql`
  query EditorLatestQuery($page: String!) {
    tasksPage(page: $page) {
      id
      title
      body
      version
      updatedBy
      updatedAt
    }
  }
`;

export interface Editable {
  readonly id: string;
  readonly path: string;
  readonly title: string;
  readonly body: string;
  readonly version: number;
}

interface Latest {
  title: string;
  body: string;
  version: number;
  updatedBy: string;
  updatedAt: string;
}

export function PageEditor({
  page,
  board,
  onDone,
}: {
  page: Editable;
  board: string | null;
  onDone: (path: string | null) => void;
}) {
  const [title, setTitle] = useState(page.title);
  const [message, setMessage] = useState('');
  const [draft, setDraft] = useState<Draft | null>(() => {
    const found = readDraft(page.id);
    return found && (found.body !== page.body || found.title !== page.title) ? found : null;
  });
  const [conflict, setConflict] = useState<Latest | null>(null);
  const [suggest, setSuggest] = useState<SuggestState | null>(null);
  const [active, setActive] = useState(0);
  const [bridge] = useState(() => new Holder());
  const initial = useRef<string | null>(null);
  const [commit, saving] = useMutation<EditorSaveMutation>(save);

  const extensions = useMemo(
    () => [
      StarterKit.configure({
        codeBlock: false,
        link: { openOnClick: false, autolink: true },
      }),
      CodeBlockLowlight.configure({ lowlight }),
      TableKit.configure({ table: { resizable: false } }),
      TaskList,
      TaskItem.configure({ nested: true }),
      Placeholder.configure({
        placeholder: 'Write, or type / for blocks and @ for pages and tasks',
      }),
      Markdown,
      HeadingIds,
      Suggest.configure({ bridge: () => bridge.get(), board }),
    ],
    [board, bridge],
  );

  const editor = useEditor({
    extensions,
    content: page.body,
    contentType: 'markdown',
    editorProps: {
      attributes: { class: cn(PROSE, 'min-h-[50vh] outline-none') },
    },
    onCreate: ({ editor }) => {
      initial.current = editor.getMarkdown();
    },
  });

  useEffect(() => {
    bridge.set({
      show: (state) => {
        setSuggest(state);
        setActive(0);
      },
      key: (event) => {
        if (!suggest?.items.length) {
          return false;
        }
        if (event.key === 'ArrowDown') {
          setActive((n) => (n + 1) % suggest.items.length);
          return true;
        }
        if (event.key === 'ArrowUp') {
          setActive((n) => (n - 1 + suggest.items.length) % suggest.items.length);
          return true;
        }
        if (event.key === 'Enter' || event.key === 'Tab') {
          const item = suggest.items[active];
          if (item) {
            suggest.pick(item);
          }
          return true;
        }
        if (event.key === 'Escape') {
          setSuggest(null);
          return true;
        }
        return false;
      },
    });
  }, [bridge, suggest, active]);

  useEffect(() => {
    if (!editor) {
      return;
    }

    let timer: ReturnType<typeof setTimeout> | undefined;
    const store = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        const body = editor.getMarkdown();
        if (body === initial.current && title === page.title) {
          localStorage.removeItem(draftKey(page.id));
          return;
        }
        localStorage.setItem(
          draftKey(page.id),
          JSON.stringify({
            base: page.version,
            title,
            body,
            savedAt: new Date().toISOString(),
          } satisfies Draft),
        );
      }, 800);
    };

    store();
    editor.on('update', store);
    return () => {
      clearTimeout(timer);
      editor.off('update', store);
    };
  }, [editor, title, page.id, page.title, page.version]);

  const submit = useCallback(
    (baseVersion: number) => {
      if (!editor) {
        return;
      }

      const body = editor.getMarkdown();
      const changedBody = body !== initial.current;
      const changedTitle = title.trim() !== page.title;
      if (!changedBody && !changedTitle && baseVersion === page.version) {
        localStorage.removeItem(draftKey(page.id));
        toast('ok', 'nothing changed');
        onDone(null);
        return;
      }

      commit({
        variables: {
          input: {
            page: page.id,
            baseVersion,
            title: changedTitle ? title.trim() : null,
            body: changedBody || baseVersion !== page.version ? body : null,
            message: message.trim() || null,
          },
        },
        onCompleted: (response) => {
          localStorage.removeItem(draftKey(page.id));
          toast('ok', `saved version ${response.tasksUpdatePage.version}`);
          onDone(response.tasksUpdatePage.path);
        },
        onError: (error) => {
          if (!isConflict(error)) {
            toast('error', error.message);
            return;
          }

          void fetchQuery<EditorLatestQuery>(
            environment,
            latest,
            { page: page.id },
            { fetchPolicy: 'network-only' },
          )
            .toPromise()
            .then((data) => {
              if (data?.tasksPage) {
                setConflict({ ...data.tasksPage });
              }
            });
        },
      });
    },
    [editor, title, message, page, commit, onDone],
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
        event.preventDefault();
        if (!saving && !conflict) {
          submit(page.version);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [submit, saving, conflict, page.version]);

  const restoreDraft = () => {
    if (!draft || !editor) {
      return;
    }
    setTitle(draft.title);
    editor.commands.setContent(draft.body, { contentType: 'markdown' });
    setDraft(null);
  };

  const discardDraft = () => {
    localStorage.removeItem(draftKey(page.id));
    setDraft(null);
  };

  return (
    <div className="space-y-4">
      {draft ? (
        <div className="flex flex-wrap items-center gap-3 rounded-md border border-warn/40 bg-warn/10 px-3 py-2 text-sm">
          <span className="flex-1">
            You have an unsaved draft from {ago(draft.savedAt)}
            {draft.base !== page.version
              ? `, written against version ${draft.base}; the page is now at ${page.version}`
              : ''}
            .
          </span>
          <Button onClick={restoreDraft}>Restore draft</Button>
          <Button variant="ghost" onClick={discardDraft}>
            Discard
          </Button>
        </div>
      ) : null}

      {conflict ? (
        <Conflict
          latest={conflict}
          mine={editor?.getMarkdown() ?? ''}
          saving={saving}
          onOverwrite={() => {
            const base = conflict.version;
            setConflict(null);
            submit(base);
          }}
          onReload={() => {
            discardDraft();
            onDone(null);
          }}
          onDismiss={() => setConflict(null)}
        />
      ) : null}

      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Page title"
        className="w-full bg-transparent text-2xl font-semibold tracking-tight outline-none placeholder:text-muted"
      />

      {editor ? <Toolbar editor={editor} /> : null}

      <div className="rounded-lg border border-line bg-panel px-6 py-5">
        <EditorContent editor={editor} />
      </div>

      {suggest?.items.length && suggest.rect ? (
        <Menu state={suggest} active={active} onHover={setActive} />
      ) : null}

      <div className="sticky bottom-0 flex flex-wrap items-center gap-3 border-t border-line bg-bg/95 py-3 backdrop-blur">
        <input
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="What changed (optional)"
          className={cn(inputClass, 'min-w-64 flex-1')}
        />
        <span className="text-xs text-muted">⌘S saves</span>
        <Button variant="ghost" onClick={() => onDone(null)}>
          Cancel
        </Button>
        <Button
          variant="primary"
          busy={saving}
          disabled={Boolean(conflict)}
          onClick={() => submit(page.version)}
        >
          Save
        </Button>
      </div>
    </div>
  );
}

function Conflict({
  latest,
  mine,
  saving,
  onOverwrite,
  onReload,
  onDismiss,
}: {
  latest: Latest;
  mine: string;
  saving: boolean;
  onOverwrite: () => void;
  onReload: () => void;
  onDismiss: () => void;
}) {
  return (
    <div className="space-y-3 rounded-md border border-bad/40 bg-bad/5 p-3">
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <span className="flex-1">
          {latest.updatedBy} saved version {latest.version} {ago(latest.updatedAt)}, after you
          opened the page. Your draft is kept.
        </span>
        <Button variant="danger" busy={saving} onClick={onOverwrite}>
          Save mine over it
        </Button>
        <Button onClick={onReload}>Discard mine, reload</Button>
        <Button variant="ghost" onClick={onDismiss}>
          Keep editing
        </Button>
      </div>
      <Diff before={latest.body} after={mine} title={`Version ${latest.version} → yours`} />
    </div>
  );
}

function Menu({
  state,
  active,
  onHover,
}: {
  state: SuggestState;
  active: number;
  onHover: (index: number) => void;
}) {
  const rect = state.rect!;

  return (
    <div
      className="fixed z-50 max-h-80 w-72 overflow-y-auto rounded-lg border border-line bg-panel p-1 text-sm shadow-xl"
      style={{ top: rect.bottom + 6, left: rect.left }}
    >
      {state.items.map((item: SuggestItem, index) => {
        const header = item.group !== state.items[index - 1]?.group ? item.group : null;
        return (
          <div key={`${item.group}:${item.id}`}>
            {header ? (
              <p className="px-2 pt-1.5 pb-0.5 text-[11px] font-medium tracking-wide text-muted uppercase">
                {header}
              </p>
            ) : null}
            <button
              onMouseDown={(e) => {
                e.preventDefault();
                state.pick(item);
              }}
              onMouseEnter={() => onHover(index)}
              className={cn(
                'flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left',
                index === active && 'bg-subtle',
              )}
            >
              <span className="truncate">{item.label}</span>
              {item.hint ? (
                <span className="ml-auto shrink-0 font-mono text-xs text-muted">{item.hint}</span>
              ) : null}
            </button>
          </div>
        );
      })}
    </div>
  );
}

interface Tool {
  icon: LucideIcon;
  title: string;
  active?: string | [string, Record<string, unknown>];
  run: (editor: TiptapEditor) => void;
}

const TOOLS: (Tool | 'gap')[] = [
  { icon: Bold, title: 'Bold', active: 'bold', run: (e) => e.chain().focus().toggleBold().run() },
  {
    icon: Italic,
    title: 'Italic',
    active: 'italic',
    run: (e) => e.chain().focus().toggleItalic().run(),
  },
  {
    icon: Strikethrough,
    title: 'Strikethrough',
    active: 'strike',
    run: (e) => e.chain().focus().toggleStrike().run(),
  },
  { icon: Code, title: 'Code', active: 'code', run: (e) => e.chain().focus().toggleCode().run() },
  {
    icon: Link2,
    title: 'Link',
    active: 'link',
    run: (e) => {
      if (e.isActive('link')) {
        e.chain().focus().unsetLink().run();
        return;
      }
      const href = window.prompt('Link to', 'https://');
      if (href) {
        e.chain().focus().setLink({ href }).run();
      }
    },
  },
  'gap',
  {
    icon: Heading2,
    title: 'Heading 2',
    active: ['heading', { level: 2 }],
    run: (e) => e.chain().focus().toggleHeading({ level: 2 }).run(),
  },
  {
    icon: Heading3,
    title: 'Heading 3',
    active: ['heading', { level: 3 }],
    run: (e) => e.chain().focus().toggleHeading({ level: 3 }).run(),
  },
  {
    icon: List,
    title: 'Bulleted list',
    active: 'bulletList',
    run: (e) => e.chain().focus().toggleBulletList().run(),
  },
  {
    icon: ListOrdered,
    title: 'Numbered list',
    active: 'orderedList',
    run: (e) => e.chain().focus().toggleOrderedList().run(),
  },
  {
    icon: ListChecks,
    title: 'Checklist',
    active: 'taskList',
    run: (e) => e.chain().focus().toggleTaskList().run(),
  },
  {
    icon: Quote,
    title: 'Quote',
    active: 'blockquote',
    run: (e) => e.chain().focus().toggleBlockquote().run(),
  },
  {
    icon: SquareCode,
    title: 'Code block',
    active: 'codeBlock',
    run: (e) => e.chain().focus().toggleCodeBlock().run(),
  },
  {
    icon: Table,
    title: 'Table',
    run: (e) => e.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(),
  },
];

function Toolbar({ editor }: { editor: TiptapEditor }) {
  const state = useEditorState({
    editor,
    selector: ({ editor }) =>
      TOOLS.map((tool) =>
        tool === 'gap' || !tool.active
          ? false
          : typeof tool.active === 'string'
            ? editor.isActive(tool.active)
            : editor.isActive(tool.active[0], tool.active[1]),
      ),
  });

  return (
    <div className="sticky top-0 z-10 flex flex-wrap items-center gap-0.5 rounded-md border border-line bg-panel p-1">
      {TOOLS.map((tool, index) =>
        tool === 'gap' ? (
          <span key={index} className="mx-1 h-5 w-px bg-line" />
        ) : (
          <button
            key={tool.title}
            title={tool.title}
            onMouseDown={(e) => {
              e.preventDefault();
              tool.run(editor);
            }}
            className={cn(
              'grid size-7 place-items-center rounded text-muted hover:bg-subtle hover:text-fg',
              state[index] && 'bg-subtle text-fg',
            )}
          >
            <tool.icon className="size-4" />
          </button>
        ),
      )}
    </div>
  );
}
