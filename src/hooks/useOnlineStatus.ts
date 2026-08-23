import { onlineManager } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

/**
 * Whether the device currently has usable connectivity.
 *
 * Reads from TanStack Query's `onlineManager`, which `subscribeToAppEnvironment()`
 * wires to NetInfo — so there is exactly one source of truth for connectivity and
 * the UI can never disagree with the query layer about it.
 */
export function useOnlineStatus(): boolean {
  const [online, setOnline] = useState(() => onlineManager.isOnline());

  useEffect(() => onlineManager.subscribe(setOnline), []);

  return online;
}
