import { useQuery, type UseQueryResult } from '@tanstack/react-query';

import { QUERY_STALE_TIME_STATIC_MS } from '@/config/constants';
import { repositories } from '@/data/container';
import type { ShijraDocument } from '@/data/models';
import { queryKeys } from '@/data/queryKeys';

/**
 * The Shijra Sharif changes rarely — new editions are the exception, not the
 * norm — so, unlike events/kalam/announcements, this is fetched once and then
 * served from the persisted cache indefinitely rather than refetched on every
 * focus/reconnect. A pull-to-refresh or explicit `refetch()` still bypasses this.
 */
export function useShijraDocuments(): UseQueryResult<ShijraDocument[]> {
  return useQuery({
    queryKey: queryKeys.shijra.list(),
    queryFn: ({ signal }) => repositories().shijra.list(signal),
    staleTime: QUERY_STALE_TIME_STATIC_MS,
  });
}

export function useShijraDocument(id: string | undefined): UseQueryResult<ShijraDocument> {
  return useQuery({
    queryKey: queryKeys.shijra.document(id ?? ''),
    queryFn: ({ signal }) => repositories().shijra.getById(id as string, signal),
    enabled: Boolean(id),
    staleTime: QUERY_STALE_TIME_STATIC_MS,
  });
}

/**
 * Resolves a document to a URI the PDF viewer can open.
 *
 * Bundled files unpack from the app bundle (instant, works offline); remote files
 * would download and cache. Cached under a revision-aware key so a new edition
 * replaces the old one instead of serving a stale file.
 */
export function useShijraUri(document: ShijraDocument | undefined): UseQueryResult<string> {
  return useQuery({
    queryKey: queryKeys.shijra.uri(document?.id ?? '', document?.revision),
    queryFn: () => repositories().shijra.resolveUri(document as ShijraDocument),
    enabled: Boolean(document),
    // A resolved file URI does not go stale within a session.
    staleTime: Infinity,
  });
}
