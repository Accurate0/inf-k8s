import { Ban, Pin, ShieldCheck, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { graphql } from 'react-relay';
import { Link } from 'react-router';
import { Action } from '@/components/Action';
import { Button, Card, Empty, Pill, Tag } from '@/components/ui';
import { useAction } from '@/lib/action';
import type { Health } from '@/lib/status';
import type { wafAddAllowlistMutation } from './__generated__/wafAddAllowlistMutation.graphql';
import type { wafCreateBlockMutation } from './__generated__/wafCreateBlockMutation.graphql';
import type { wafDeleteBlockMutation } from './__generated__/wafDeleteBlockMutation.graphql';
import type { wafMakePermanentMutation } from './__generated__/wafMakePermanentMutation.graphql';
import type { wafRemoveAllowlistMutation } from './__generated__/wafRemoveAllowlistMutation.graphql';

export const inputClass =
  'h-8 rounded-md border border-line bg-panel px-2 text-sm outline-none placeholder:text-muted focus:border-accent';

const createBlock = graphql`
  mutation wafCreateBlockMutation($input: WafCreateBlockInput!) {
    wafCreateBlock(input: $input) {
      id
      name
      enforced
      expiresAt
    }
  }
`;

const deleteBlock = graphql`
  mutation wafDeleteBlockMutation($name: String!) {
    wafDeleteBlock(name: $name)
  }
`;

const makePermanent = graphql`
  mutation wafMakePermanentMutation($name: String!) {
    wafMakeBlockPermanent(name: $name) {
      id
      expiresAt
    }
  }
`;

const addAllowlist = graphql`
  mutation wafAddAllowlistMutation($cidr: String!, $note: String) {
    wafAddAllowlist(cidr: $cidr, note: $note) {
      manual {
        id
      }
    }
  }
`;

const removeAllowlist = graphql`
  mutation wafRemoveAllowlistMutation($cidr: String!) {
    wafRemoveAllowlist(cidr: $cidr) {
      manual {
        id
      }
    }
  }
`;

export const NoAccess = () => (
  <Card>
    <Empty>
      The graph returned nothing here; your token may lack the <Tag>waf:block:read</Tag> scope.
    </Empty>
  </Card>
);

export const IpLink = ({ addr }: { addr: string }) => (
  <Link
    to={`/waf/ip/${encodeURIComponent(addr)}`}
    className="font-mono text-accent hover:underline"
  >
    {addr}
  </Link>
);

export function BlockForm({
  cidr,
  onDone,
  label = 'Block',
}: {
  cidr: string;
  onDone?: () => void;
  label?: string;
}) {
  const [reason, setReason] = useState('');
  const [ttl, setTtl] = useState('');
  const { run, busy, allowed, denied } = useAction<wafCreateBlockMutation>(
    createBlock,
    'waf:block:write',
  );

  const submit = (e: React.FormEvent) => {
    e.preventDefault();

    const ttlHours = ttl ? Number(ttl) : null;
    run(
      { input: { cidr, reason: reason || null, ttlHours } },
      ttlHours ? `Blocked ${cidr} for ${ttlHours}h` : `Blocked ${cidr} permanently`,
      () => {
        setReason('');
        setTtl('');
        onDone?.();
      },
    );
  };

  return (
    <form onSubmit={submit} className="flex items-center gap-1.5">
      <input
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        placeholder="reason"
        className={`${inputClass} w-44`}
      />
      <input
        value={ttl}
        onChange={(e) => setTtl(e.target.value)}
        type="number"
        min={1}
        placeholder="ttl h"
        title="hours until it expires; empty blocks permanently"
        className={`${inputClass} w-20`}
      />
      <Button type="submit" variant="danger" busy={busy} disabled={!allowed} title={denied}>
        <Ban className="size-3.5" />
        {label}
      </Button>
    </form>
  );
}

export const UnblockButton = ({ name, onDone }: { name: string; onDone?: () => void }) => (
  <Action<wafDeleteBlockMutation>
    mutation={deleteBlock}
    variables={{ name }}
    scope="waf:block:write"
    done="Unblocked"
    onDone={onDone}
  >
    Unblock
  </Action>
);

export const PinButton = ({ name, onDone }: { name: string; onDone?: () => void }) => (
  <Action<wafMakePermanentMutation>
    mutation={makePermanent}
    variables={{ name }}
    scope="waf:block:write"
    done="Block made permanent"
    variant="ghost"
    onDone={onDone}
  >
    <Pin className="size-3.5" />
    Pin
  </Action>
);

export function AllowForm({ cidr: fixed, onDone }: { cidr?: string; onDone?: () => void }) {
  const [cidr, setCidr] = useState('');
  const [note, setNote] = useState('');
  const { run, busy, allowed, denied } = useAction<wafAddAllowlistMutation>(
    addAllowlist,
    'waf:allowlist:write',
  );

  const submit = (e: React.FormEvent) => {
    e.preventDefault();

    const target = fixed ?? cidr.trim();
    run({ cidr: target, note: note || null }, `${target} will never be blocked`, () => {
      setCidr('');
      setNote('');
      onDone?.();
    });
  };

  return (
    <form onSubmit={submit} className="flex items-center gap-1.5">
      {fixed ? null : (
        <input
          value={cidr}
          onChange={(e) => setCidr(e.target.value)}
          placeholder="CIDR"
          required
          className={`${inputClass} w-44 font-mono`}
        />
      )}
      <input
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="note"
        className={`${inputClass} w-44`}
      />
      <Button type="submit" busy={busy} disabled={!allowed} title={denied}>
        <ShieldCheck className="size-3.5" />
        Never block
      </Button>
    </form>
  );
}

export const RemoveAllowButton = ({ cidr, onDone }: { cidr: string; onDone?: () => void }) => (
  <Action<wafRemoveAllowlistMutation>
    mutation={removeAllowlist}
    variables={{ cidr }}
    scope="waf:allowlist:write"
    done={`Removed ${cidr} from the allowlist`}
    confirm={`Remove ${cidr} from the allowlist? Workflows may block it again.`}
    variant="ghost"
    onDone={onDone}
  >
    <Trash2 className="size-3.5" />
  </Action>
);

export const BlockState = ({ enforced, strikes }: { enforced: boolean; strikes: number }) => (
  <span className="inline-flex items-center gap-1.5">
    <Pill health={enforced ? 'ready' : 'progressing'}>{enforced ? 'enforced' : 'pending'}</Pill>
    {strikes > 0 ? (
      <span className="text-xs text-muted" title="strikes">
        ×{strikes}
      </span>
    ) : null}
  </span>
);

const MODE_HEALTH: Record<string, Health> = {
  active: 'ready',
  enabled: 'ready',
  'dry-run': 'progressing',
  disabled: 'suspended',
};

export const ModeTag = ({ mode }: { mode: string }) => (
  <Pill health={MODE_HEALTH[mode] ?? 'unknown'}>{mode}</Pill>
);

export const Severity = ({ severity }: { severity: string }) =>
  severity === 'critical' ? <Tag className="text-bad">critical</Tag> : <Tag>{severity}</Tag>;
