import { type ShijraDocument, sortLanguages } from '@/data/models';
import type { ContentDataSource } from '@/data/sources/types';
import { AppError } from '@/lib/result';
import { resolveMediaUri } from '@/lib/mediaCache';

/**
 * Resolves Shijra documents to something the PDF viewer can open.
 *
 * Bundled PDFs are unpacked from the app bundle to a local file URI; remote PDFs
 * would be downloaded and cached. Either way the viewer receives a plain URI, so
 * moving the documents to backend storage later needs no viewer change.
 */
export class ShijraRepository {
  constructor(private readonly source: ContentDataSource) {}

  async list(signal?: AbortSignal): Promise<ShijraDocument[]> {
    const documents = await this.source.listShijraDocuments(signal);
    const order = sortLanguages(documents.map((document) => document.language));
    return [...documents].sort((a, b) => order.indexOf(a.language) - order.indexOf(b.language));
  }

  async getById(id: string, signal?: AbortSignal): Promise<ShijraDocument> {
    const documents = await this.list(signal);
    const found = documents.find((document) => document.id === id);
    if (!found) {
      throw new AppError('notFound', 'This document could not be found.', { retryable: false });
    }
    return found;
  }

  /**
   * Returns a local `file://` URI the PDF viewer can render. Bundled documents
   * unpack instantly; a remote document downloads once and is cached under a
   * revision-aware key, so a new edition replaces the old one automatically.
   */
  resolveUri(document: ShijraDocument): Promise<string> {
    return resolveMediaUri(document.source, `shijra-${document.id}-${document.revision ?? 'v1'}`);
  }
}
