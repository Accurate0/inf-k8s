import { useLayoutEffect, useRef } from 'react';
import { Ansi } from './Ansi';
import { cn } from '@/lib/cn';

// a log tail reads from the end, so it opens scrolled to the newest line
export function Tail({ text, className }: { text: string | null | undefined; className?: string }) {
  const ref = useRef<HTMLPreElement>(null);
  const pinned = useRef(true);

  // follows new output only while the reader is at the bottom
  useLayoutEffect(() => {
    if (ref.current && pinned.current) {
      ref.current.scrollTop = ref.current.scrollHeight;
    }
  }, [text]);

  const onScroll = () => {
    const el = ref.current;
    if (el) {
      pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < 8;
    }
  };

  return (
    <pre
      ref={ref}
      onScroll={onScroll}
      className={cn(
        'max-h-96 overflow-auto rounded-md bg-subtle p-3 font-mono text-[11px] leading-relaxed whitespace-pre-wrap',
        className,
      )}
    >
      {text ? <Ansi text={text} /> : 'No log.'}
    </pre>
  );
}
