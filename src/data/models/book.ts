import type { MediaSource } from './media';

/**
 * Library books and kitabs. There is no in-app reader at this stage: each book
 * exposes an external link (Google Drive, a publisher, an archive) which opens
 * outside the app after an explicit user tap.
 */
export type BookCategory = 'Tasawwuf' | 'Malfuzat' | 'History' | 'Kalam' | 'Other';

export const BOOK_CATEGORIES: readonly BookCategory[] = [
  'Tasawwuf',
  'Malfuzat',
  'History',
  'Kalam',
  'Other',
];

export type Book = {
  readonly id: string;
  readonly title: string;
  readonly author: string;
  readonly category: BookCategory;
  /** Display label for the language the book is written in. */
  readonly language: string;
  readonly cover?: MediaSource;
  /** Short label printed on the generated spine when there is no cover art. */
  readonly spineLabel: string;
  /**
   * External link (Drive, publisher, archive) that opens outside the app. Optional
   * — a book with only `pdfSource` still offers "View"; one with neither shows no
   * action, so the UI never offers a button that leads nowhere.
   */
  readonly downloadUrl?: string;
  readonly sizeLabel?: string;
  /**
   * A directly-openable PDF, when one exists. Lets the book open in the in-app
   * viewer instead of only linking out; `downloadUrl`, when present, stays
   * available as an additional action either way.
   */
  readonly pdfSource?: MediaSource;
  /** Bumped by the backend when the row changes, so caches can be invalidated. */
  readonly revision?: string;
};

export function matchesBookQuery(book: Book, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return book.title.toLowerCase().includes(needle) || book.author.toLowerCase().includes(needle);
}

/** Alphabetical, ascending by title. */
export function sortBooks(items: readonly Book[]): Book[] {
  return [...items].sort((a, b) => a.title.localeCompare(b.title));
}
