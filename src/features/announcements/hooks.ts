import { useQuery, type UseQueryResult } from '@tanstack/react-query';

import { repositories } from '@/data/container';
import type { Announcement } from '@/data/models';
import { queryKeys } from '@/data/queryKeys';

export function useAnnouncements(): UseQueryResult<Announcement[]> {
  return useQuery({
    queryKey: queryKeys.announcements.list(),
    queryFn: ({ signal }) => repositories().announcements.list(signal),
  });
}

/** The single announcement promoted on the Home banner. */
export function useLatestAnnouncement(): UseQueryResult<Announcement | null> {
  return useQuery({
    queryKey: queryKeys.announcements.latest(),
    queryFn: ({ signal }) => repositories().announcements.latest(signal),
  });
}

export function useAnnouncement(id: string | undefined): UseQueryResult<Announcement> {
  return useQuery({
    queryKey: queryKeys.announcements.detail(id ?? ''),
    queryFn: ({ signal }) => repositories().announcements.getById(id as string, signal),
    enabled: Boolean(id),
  });
}
