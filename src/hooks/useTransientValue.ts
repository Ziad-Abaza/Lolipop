import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Holds a value that automatically resets to `null` after `durationMs`,
 * cleaning up pending timers on unmount or subsequent triggers.
 */
export function useTransientValue<T>(durationMs: number): [T | null, (val: T) => void] {
  const [value, setValue] = useState<T | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const trigger = useCallback(
    (nextVal: T) => {
      setValue(nextVal);
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => {
        setValue((prev) => (prev === nextVal ? null : prev));
        timerRef.current = null;
      }, durationMs);
    },
    [durationMs]
  );

  return [value, trigger];
}
