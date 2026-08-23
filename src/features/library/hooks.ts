import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { useMemo } from 'react';

import { repositories } from '@/data/container';
import { type Book, matchesBookQuery } from '@/data/models';
import { queryKeys } from '@/data/queryKeys';
import { QUERY_STALE_TIME_STATIC_MS } from '@/config/constants';

export function useBooks(): UseQueryResult<Book[]> {
  return useQuery({
    queryKey: queryKeys.library.list(),
    queryFn: ({ signal }) => repositories().library.list(signal),
  });
}

export function useBook(id: string | undefined): UseQueryResult<Book> {
  return useQuery({
    queryKey: queryKeys.library.detail(id ?? ''),
    queryFn: ({ signal }) => repositories().library.getById(id as string, signal),
    enabled: Boolean(id),
  });
}

/**
 * Search runs client-side against the cached list — plain title/author search
 * only. Category tabs were removed for simplicity; author/category filtering can
 * return as a dedicated control later without changing this hook's shape.
 */
export function useBookSearch(query: string): UseQueryResult<Book[]> & { results: Book[] } {
  const books = useBooks();

  const results = useMemo(
    () => (books.data ?? []).filter((book) => matchesBookQuery(book, query)),
    [books.data, query],
  );

  return { ...books, results };
}

/**
 * Resolves a book's PDF to a local URI, downloading it once. A resolved file does
 * not go stale within a session — see `useShijraUri`.
 */
export function useBookUri(book: Book | undefined): UseQueryResult<string> {
  return useQuery({
    queryKey: queryKeys.library.uri(book?.id ?? '', book?.revision),
    queryFn: () => repositories().library.resolveUri(book as Book),
    enabled: Boolean(book?.pdfSource),
    staleTime: QUERY_STALE_TIME_STATIC_MS,
  });
}
