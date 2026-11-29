import type { EventStatus } from '@/data/models';
import type { LibraryFilter } from '@/data/repositories';

/**
 * Every cache key in one place, so invalidation is never guesswork and a rename
 * is a compile error rather than a silent stale read.
 */
export const queryKeys = {
  events: {
    all: ['events'] as const,
    list: () => [...queryKeys.events.all, 'list'] as const,
    byStatus: (status: EventStatus) => [...queryKeys.events.all, 'status', status] as const,
    detail: (id: string) => [...queryKeys.events.all, 'detail', id] as const,
    cities: () => [...queryKeys.events.all, 'cities'] as const,
  },
  kalam: {
    all: ['kalam'] as const,
    list: () => [...queryKeys.kalam.all, 'list'] as const,
    detail: (id: string) => [...queryKeys.kalam.all, 'detail', id] as const,
    pdfUri: (id: string, language: string, revision?: string) =>
      [...queryKeys.kalam.all, 'pdf-uri', id, language, revision ?? 'v1'] as const,
  },
  shijra: {
    all: ['shijra'] as const,
    list: () => [...queryKeys.shijra.all, 'list'] as const,
    document: (id: string) => [...queryKeys.shijra.all, 'document', id] as const,
    uri: (id: string, revision?: string) =>
      [...queryKeys.shijra.all, 'uri', id, revision ?? 'v1'] as const,
  },
  library: {
    all: ['library'] as const,
    list: () => [...queryKeys.library.all, 'list'] as const,
    detail: (id: string) => [...queryKeys.library.all, 'detail', id] as const,
    search: (filter: LibraryFilter) =>
      [...queryKeys.library.all, 'search', filter.query ?? '', filter.category ?? 'All'] as const,
    categories: () => [...queryKeys.library.all, 'categories'] as const,
    uri: (id: string, revision?: string) =>
      [...queryKeys.library.all, 'uri', id, revision ?? 'v1'] as const,
  },
  announcements: {
    all: ['announcements'] as const,
    list: () => [...queryKeys.announcements.all, 'list'] as const,
    latest: () => [...queryKeys.announcements.all, 'latest'] as const,
    detail: (id: string) => [...queryKeys.announcements.all, 'detail', id] as const,
  },
  /** The backend's "what changed" signal itself — see `useContentVersionSync`. */
  contentVersions: {
    all: ['content-versions'] as const,
  },
} as const;
