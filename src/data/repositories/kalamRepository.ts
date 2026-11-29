import {
  type Kalam,
  type LanguageCode,
  findRendition,
  matchesKalamQuery,
  sortKalam,
} from '@/data/models';
import type { ContentDataSource } from '@/data/sources/types';
import { AppError } from '@/lib/result';
import { resolveMediaUri } from '@/lib/mediaCache';

export class KalamRepository {
  constructor(private readonly source: ContentDataSource) {}

  async list(signal?: AbortSignal): Promise<Kalam[]> {
    return sortKalam(await this.source.listKalam(signal));
  }

  /**
   * Search runs client-side against the cached list, so it is instant and works
   * offline. When the collection outgrows that, this method becomes a server query
   * and nothing above it changes.
   */
  async search(query: string, signal?: AbortSignal): Promise<Kalam[]> {
    const items = await this.list(signal);
    if (!query.trim()) return items;
    return items.filter((kalam) => matchesKalamQuery(kalam, query));
  }

  getById(id: string, signal?: AbortSignal): Promise<Kalam> {
    return this.source.getKalam(id, signal);
  }

  /**
   * Returns a local `file://` URI for a rendition's PDF, downloading it once. A
   * resolved file does not go stale within a session — see `ShijraRepository`.
   */
  async resolveUri(kalam: Kalam, language: LanguageCode): Promise<string> {
    const rendition = findRendition(kalam, language);
    if (!rendition?.pdf) {
      throw new AppError('notFound', 'This kalam has no PDF in that language.', {
        retryable: false,
      });
    }
    return resolveMediaUri(rendition.pdf, `kalam-${kalam.id}-${language}-${rendition.revision ?? 'v1'}`);
  }
}
