import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import NetInfo from '@react-native-community/netinfo';
import { QueryClient, focusManager, keepPreviousData, onlineManager } from '@tanstack/react-query';
import { AppState, type AppStateStatus } from 'react-native';

import { QUERY_CACHE_TIME_MS, QUERY_STALE_TIME_MS } from '@/config/constants';
import { StorageKeys, zustandStorage } from '@/lib/storage';
import { AppError } from '@/lib/result';

/**
 * Query configuration.
 *
 * The cache is persisted to disk, so the app opens with real content while offline
 * and only shows an error when there is nothing cached at all. Retries are skipped
 * for errors that cannot succeed on a second attempt.
 */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: QUERY_STALE_TIME_MS,
        gcTime: QUERY_CACHE_TIME_MS,
        retry: (failureCount, error) => {
          if (error instanceof AppError && !error.retryable) return false;
          return failureCount < 2;
        },
        retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 8000),
        refetchOnReconnect: true,
        refetchOnWindowFocus: true,
        // Never blank the screen while a refetch is in flight — the reader keeps
        // whatever was already on screen until fresh data lands.
        placeholderData: keepPreviousData,
      },
      mutations: { retry: 0 },
    },
  });
}

export const queryPersister = createAsyncStoragePersister({
  storage: zustandStorage,
  key: StorageKeys.queryCache,
  throttleTime: 2000,
});

/**
 * Bridges React Native connectivity and foreground state into TanStack Query, so
 * queries pause offline, refetch on reconnect, and refresh when the app returns to
 * the foreground. Returns a teardown for the root layout's effect.
 */
export function subscribeToAppEnvironment(): () => void {
  let unsubscribeNetwork: (() => void) | undefined;

  onlineManager.setEventListener((setOnline) => {
    unsubscribeNetwork = NetInfo.addEventListener((state) => {
      setOnline(Boolean(state.isConnected && state.isInternetReachable !== false));
    });
    return unsubscribeNetwork;
  });

  const appStateSubscription = AppState.addEventListener('change', (status: AppStateStatus) => {
    focusManager.setFocused(status === 'active');
  });

  return () => {
    unsubscribeNetwork?.();
    appStateSubscription.remove();
  };
}
