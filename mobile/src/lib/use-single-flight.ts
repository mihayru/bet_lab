import { useCallback, useRef, useState } from 'react';

/**
 * Wraps an async action so a second tap while it runs is ignored.
 * The ref blocks re-entry at once; `pending` (state) only drives the disabled look,
 * because a re-render can come after a fast second tap.
 */
export function useSingleFlight<A extends unknown[]>(
  action: (...args: A) => Promise<void>,
): [run: (...args: A) => Promise<void>, pending: boolean] {
  const inFlight = useRef(false);
  const [pending, setPending] = useState(false);

  const run = useCallback(
    async (...args: A) => {
      if (inFlight.current) {
        return;
      }
      inFlight.current = true;
      setPending(true);
      try {
        await action(...args);
      } finally {
        inFlight.current = false;
        setPending(false);
      }
    },
    [action],
  );

  return [run, pending];
}
