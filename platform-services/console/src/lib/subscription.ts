import { useEffect, useMemo, useRef, useState } from 'react';
import { useSubscription } from 'react-relay';
import type { GraphQLSubscriptionConfig, OperationType } from 'relay-runtime';
import { onReconnected } from '../relay';

const MIN_DELAY_MS = 1_000;
const MAX_DELAY_MS = 30_000;

export function useLiveSubscription<T extends OperationType>(
  config: GraphQLSubscriptionConfig<T>,
  onResync: () => void,
) {
  const [attempt, setAttempt] = useState(0);
  const delay = useRef(MIN_DELAY_MS);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const resync = useRef(onResync);

  useEffect(() => {
    resync.current = onResync;
  }, [onResync]);

  useEffect(() => onReconnected(() => resync.current()), []);

  useEffect(() => {
    if (attempt > 0) {
      resync.current();
    }
  }, [attempt]);

  useEffect(() => () => clearTimeout(timer.current), [config]);

  const live = useMemo<GraphQLSubscriptionConfig<T>>(() => {
    const retry = () => {
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setAttempt((n) => n + 1), delay.current);
      delay.current = Math.min(delay.current * 2, MAX_DELAY_MS);
    };

    return {
      ...config,
      cacheConfig: {
        ...config.cacheConfig,
        metadata: { ...config.cacheConfig?.metadata, attempt },
      },
      onNext: (response) => {
        delay.current = MIN_DELAY_MS;
        config.onNext?.(response);
      },
      onCompleted: () => {
        config.onCompleted?.();
        retry();
      },
      onError: (error) => {
        config.onError?.(error);
        retry();
      },
    };
  }, [config, attempt]);

  useSubscription(live);
}
