import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { EmptyState } from './EmptyState';
import { ErrorState } from './ErrorState';
import { LoadingState, type LoadingStateProps } from './LoadingState';

export type QueryBoundaryProps<T> = {
  query: Pick<UseQueryResult<T>, 'data' | 'isPending' | 'isError' | 'error' | 'refetch'>;
  children: (data: T) => ReactNode;
  /** Returns true when the loaded data should render as an empty state instead. */
  isEmpty?: (data: T) => boolean;
  empty?: {
    title: string;
    message: string;
    icon?: ReactNode;
    action?: { label: string; onPress: () => void };
  };
  loading?: LoadingStateProps;
  errorTitle?: string;
};

/**
 * The single place loading, error and empty are decided.
 *
 * Every list and detail screen renders through this, so the four states are handled
 * identically everywhere and a screen author cannot forget one. Cached data keeps
 * rendering during a background refetch — the boundary only shows the error state
 * when there is nothing to show at all.
 */
export function QueryBoundary<T>({
  query,
  children,
  isEmpty,
  empty,
  loading,
  errorTitle,
}: QueryBoundaryProps<T>): React.JSX.Element {
  if (query.isPending) {
    return <LoadingState {...loading} />;
  }

  if (query.isError && query.data === undefined) {
    return (
      <ErrorState
        error={query.error}
        onRetry={() => {
          void query.refetch();
        }}
        {...(errorTitle ? { title: errorTitle } : {})}
      />
    );
  }

  const data = query.data as T;

  if (empty && isEmpty?.(data)) {
    return <EmptyState {...empty} />;
  }

  return <>{children(data)}</>;
}
