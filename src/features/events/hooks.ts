import { useQuery, useQueryClient, type UseQueryResult } from '@tanstack/react-query';
import { useEffect } from 'react';

import { repositories } from '@/data/container';
import type { EventStatus, RabbaniEvent } from '@/data/models';
import { queryKeys } from '@/data/queryKeys';
import { syncReminders } from '@/notifications/scheduler';

export function useEvents(status: EventStatus): UseQueryResult<RabbaniEvent[]> {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: queryKeys.events.byStatus(status),
    queryFn: ({ signal }) => repositories().events.listByStatus(status, signal),
  });

  // Whenever fresh events arrive, reconcile the OS reminder schedule against them:
  // a rescheduled or cancelled event must move or drop its reminder.
  useEffect(() => {
    if (query.data) void syncReminders(query.data);
  }, [query.data]);

  // Also prime every event's own detail cache with this fresh copy. Without this,
  // a program's own `useEvent(id)` query keeps whatever it last fetched until its
  // own 5-minute staleTime elapses — so an edit visible here (a new cover image, a
  // link) would not show up on the detail screen for up to 5 minutes even though
  // the list right here already reflects it.
  useEffect(() => {
    if (!query.data) return;
    for (const event of query.data) {
      queryClient.setQueryData(queryKeys.events.detail(event.id), event);
    }
  }, [query.data, queryClient]);

  return query;
}

export function useEvent(id: string | undefined): UseQueryResult<RabbaniEvent> {
  return useQuery({
    queryKey: queryKeys.events.detail(id ?? ''),
    queryFn: ({ signal }) => repositories().events.getById(id as string, signal),
    enabled: Boolean(id),
  });
}

/**
 * Distinct cities across all events.
 *
 * Not rendered anywhere yet — this is the data the future location filter at the
 * top of Home will use. Keeping it here means adding that filter is a UI change
 * only.
 */
export function useEventCities(): UseQueryResult<string[]> {
  return useQuery({
    queryKey: queryKeys.events.cities(),
    queryFn: ({ signal }) => repositories().events.listCities(signal),
  });
}
