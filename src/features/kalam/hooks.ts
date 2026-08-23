import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { useMemo } from 'react';

import { QUERY_STALE_TIME_STATIC_MS } from '@/config/constants';
import { repositories } from '@/data/container';
import { type Kalam, type LanguageCode, findRendition, matchesKalamQuery } from '@/data/models';
import { queryKeys } from '@/data/queryKeys';

export function useKalamList(): UseQueryResult<Kalam[]> {
  return useQuery({
    queryKey: queryKeys.kalam.list(),
    queryFn: ({ signal }) => repositories().kalam.list(signal),
  });
}

/**
 * Search filters the already-cached list rather than issuing a request per
 * keystroke, so results are instant and available offline. When the collection
 * grows past what is sensible to hold in memory, swap this for a query keyed on the
 * search term — the component contract does not change.
 */
export function useKalamSearch(query: string): UseQueryResult<Kalam[]> & { results: Kalam[] } {
  const list = useKalamList();

  const results = useMemo(() => {
    const items = list.data ?? [];
    if (!query.trim()) return items;
    return items.filter((kalam) => matchesKalamQuery(kalam, query));
  }, [list.data, query]);

  return { ...list, results };
}

export function useKalam(id: string | undefined): UseQueryResult<Kalam> {
  return useQuery({
    queryKey: queryKeys.kalam.detail(id ?? ''),
    queryFn: ({ signal }) => repositories().kalam.getById(id as string, signal),
    enabled: Boolean(id),
  });
}

/** Resolves a rendition's PDF to a local URI, downloading it once. */
export function useKalamPdfUri(
  kalam: Kalam | undefined,
  language: LanguageCode | undefined,
): UseQueryResult<string> {
  const revision = kalam && language ? findRendition(kalam, language)?.revision : undefined;

  return useQuery({
    queryKey: queryKeys.kalam.pdfUri(kalam?.id ?? '', language ?? '', revision),
    queryFn: () => repositories().kalam.resolveUri(kalam as Kalam, language as LanguageCode),
    enabled: Boolean(kalam && language),
    staleTime: QUERY_STALE_TIME_STATIC_MS,
  });
}
