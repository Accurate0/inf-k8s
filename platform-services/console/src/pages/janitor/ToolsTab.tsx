import { Send, Upload } from 'lucide-react';
import { useState } from 'react';
import { graphql } from 'react-relay';
import { Button, Card } from '@/components/ui';
import { useAction } from '@/lib/action';
import { cn } from '@/lib/cn';
import type { ToolsTabCommandMutation } from './__generated__/ToolsTabCommandMutation.graphql';
import type { ToolsTabReplayMutation } from './__generated__/ToolsTabReplayMutation.graphql';

const inputClass =
  'h-8 rounded-md border border-line bg-panel px-2 text-sm outline-none placeholder:text-muted focus:border-accent';

const command = graphql`
  mutation ToolsTabCommandMutation($input: JanitorCommandInput!) {
    janitorCommand(input: $input)
  }
`;

const replay = graphql`
  mutation ToolsTabReplayMutation(
    $source: JanitorWebhookSource!
    $event: String
    $payload: String!
  ) {
    janitorReplayWebhook(source: $source, event: $event, payload: $payload)
  }
`;

type Pr = { owner: string; repo: string; number: number };

// accepts owner/repo#12 or a pull request url
function parsePr(text: string): Pr | null {
  const match =
    /([\w.-]+)\/([\w.-]+)(?:#|\/pulls?\/)(\d+)/.exec(text.trim()) ??
    /^([\w.-]+)\/([\w.-]+)\s+(\d+)$/.exec(text.trim());
  return match ? { owner: match[1], repo: match[2], number: Number(match[3]) } : null;
}

export function ToolsTab() {
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <CommandTool />
      <ReplayTool />
    </div>
  );
}

function CommandTool() {
  const [target, setTarget] = useState('');
  const [kind, setKind] = useState<'PR' | 'ISSUE'>('PR');
  const [body, setBody] = useState('/janitor ');
  const [result, setResult] = useState<string | null>(null);
  const run = useAction<ToolsTabCommandMutation>(command, 'janitor:action:run');
  const parsed = parsePr(target);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!parsed) {
      return;
    }

    run.run({ input: { ...parsed, target: kind, body } }, 'Command dispatched', (response) =>
      setResult(JSON.stringify(response.janitorCommand, null, 2)),
    );
  };

  return (
    <Card title="Comment command">
      <form onSubmit={submit} className="space-y-3 p-4">
        <p className="text-xs text-muted">
          Dispatched as if the comment had been posted; nothing is posted.
        </p>
        <div className="flex flex-wrap gap-2">
          <input
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            placeholder="owner/repo#12"
            className={cn(inputClass, 'w-64 font-mono')}
          />
          <select
            value={kind}
            onChange={(e) => setKind(e.target.value as 'PR' | 'ISSUE')}
            className={inputClass}
          >
            <option value="PR">pull request</option>
            <option value="ISSUE">issue</option>
          </select>
        </div>
        <input
          value={body}
          onChange={(e) => setBody(e.target.value)}
          className={cn(inputClass, 'w-full font-mono')}
        />
        <Button
          type="submit"
          variant="primary"
          busy={run.busy}
          disabled={!parsed || !run.allowed}
          title={run.denied}
        >
          <Send className="size-4" />
          Dispatch
        </Button>
        {result ? (
          <pre className="max-h-64 overflow-auto rounded-md bg-subtle p-3 font-mono text-xs">
            {result}
          </pre>
        ) : null}
      </form>
    </Card>
  );
}

function ReplayTool() {
  const [source, setSource] = useState<'FORGEJO' | 'GITHUB' | 'FLUX'>('FORGEJO');
  const [event, setEvent] = useState('');
  const [payload, setPayload] = useState('');
  const [status, setStatus] = useState<number | null>(null);
  const replayAction = useAction<ToolsTabReplayMutation>(replay, 'janitor:webhook:replay');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();

    replayAction.run(
      { source, event: event.trim() || null, payload },
      'Webhook replayed',
      (response) => setStatus(response.janitorReplayWebhook),
    );
  };

  return (
    <Card title="Replay a webhook">
      <form onSubmit={submit} className="space-y-3 p-4">
        <div className="flex flex-wrap gap-2">
          <select
            value={source}
            onChange={(e) => setSource(e.target.value as 'FORGEJO' | 'GITHUB' | 'FLUX')}
            className={inputClass}
          >
            <option value="FORGEJO">forgejo</option>
            <option value="GITHUB">github</option>
            <option value="FLUX">flux</option>
          </select>
          <input
            value={event}
            onChange={(e) => setEvent(e.target.value)}
            placeholder="event, inferred when empty"
            className={cn(inputClass, 'w-64 font-mono')}
          />
        </div>
        <textarea
          value={payload}
          onChange={(e) => setPayload(e.target.value)}
          rows={8}
          spellCheck={false}
          placeholder="the saved webhook payload as JSON"
          required
          className="w-full rounded-md border border-line bg-panel p-2 font-mono text-xs outline-none focus:border-accent"
        />
        <div className="flex items-center gap-3">
          <Button
            type="submit"
            variant="primary"
            busy={replayAction.busy}
            disabled={!replayAction.allowed}
            title={replayAction.denied}
          >
            <Upload className="size-4" />
            Replay
          </Button>
          {status != null ? (
            <span className={cn('text-sm', status < 400 ? 'text-ok' : 'text-bad')}>
              handler returned {status}
            </span>
          ) : null}
        </div>
      </form>
    </Card>
  );
}
