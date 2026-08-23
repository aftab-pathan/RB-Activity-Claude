import { useEffect, useState } from 'react';

/**
 * Delays a rapidly-changing value. Used by the search fields so filtering does not
 * run on every keystroke — and, once search moves server-side, so the network does
 * not either.
 */
export function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}
