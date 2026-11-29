import { type Book, type BookCategory, matchesBookQuery, sortBooks } from '@/data/models';
import type { ContentDataSource } from '@/data/sources/types';
import { AppError } from '@/lib/result';
import { resolveMediaUri } from '@/lib/mediaCache';

export type LibraryFilter = {
  query?: string;
  category?: BookCategory | 'All';
};

export class LibraryRepository {
  constructor(private readonly source: ContentDataSource) {}

  async list(signal?: AbortSignal): Promise<Book[]> {
    return sortBooks(await this.source.listBooks(signal));
  }

  async getById(id: string, signal?: AbortSignal): Promise<Book> {
    const books = await this.list(signal);
    const found = books.find((book) => book.id === id);
    if (!found) {
      throw new AppError('notFound', 'This book could not be found.', { retryable: false });
    }
    return found;
  }

  /**
   * Returns a local `file://` URI for a book's in-app PDF, downloading it once. A
   * resolved file does not go stale within a session — see `ShijraRepository`.
   */
  async resolveUri(book: Book): Promise<string> {
    if (!book.pdfSource) {
      throw new AppError('notFound', 'This book has no in-app PDF.', { retryable: false });
    }
    return resolveMediaUri(book.pdfSource, `book-${book.id}-${book.revision ?? 'v1'}`);
  }

  async search(filter: LibraryFilter, signal?: AbortSignal): Promise<Book[]> {
    const books = await this.list(signal);
    return books.filter(
      (book) =>
        (!filter.category || filter.category === 'All' || book.category === filter.category) &&
        matchesBookQuery(book, filter.query ?? ''),
    );
  }

  /** Only the categories that actually have books, so no filter chip is a dead end. */
  async listCategories(signal?: AbortSignal): Promise<BookCategory[]> {
    const books = await this.list(signal);
    return [...new Set(books.map((book) => book.category))];
  }
}
