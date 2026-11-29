import type { ContentDataSource, ContentVersions } from '@/data/sources/types';

/**
 * Wraps `ContentDataSource.getContentVersions` so `useContentVersionSync` goes
 * through the same repository seam as everything else, rather than reaching into
 * a data source directly. See `ContentVersions` for what this returns.
 */
export class ContentVersionRepository {
  constructor(private readonly source: ContentDataSource) {}

  get(signal?: AbortSignal): Promise<ContentVersions> {
    return this.source.getContentVersions?.(signal) ?? Promise.resolve({});
  }
}
