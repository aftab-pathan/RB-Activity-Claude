import type { LanguageCode } from './language';
import type { MediaSource } from './media';

/**
 * A Kalam has one identity and many renditions. Each rendition is either text
 * (preferred — it reflows, scales and is accessible), a scanned/typeset PDF of the
 * lyrics (for calligraphy or typesetting that cannot be transcribed), or both. Most
 * Kalam ship a PDF; when a rendition has a PDF and no text, the reader shows the PDF
 * only — there is nothing to toggle to.
 */

export type KalamRendition = {
  readonly language: LanguageCode;
  /** Plain text with `\n` line breaks and `\n\n` between stanzas. */
  readonly lyrics?: string;
  /** Bundled or remote PDF of the same lyrics — multi-page, pinch-zoomable. */
  readonly pdf?: MediaSource;
  /** Bumped by the backend when the row changes, so caches can be invalidated. */
  readonly revision?: string;
};

export type Kalam = {
  readonly id: string;
  readonly title: string;
  readonly author: string;
  readonly renditions: readonly KalamRendition[];
  readonly tags?: readonly string[];
};

export function kalamLanguages(kalam: Kalam): LanguageCode[] {
  return kalam.renditions.map((rendition) => rendition.language);
}

export function findRendition(kalam: Kalam, language: LanguageCode): KalamRendition | undefined {
  return kalam.renditions.find((rendition) => rendition.language === language);
}

/**
 * Picks which rendition to open with: the reader's preferred language when the
 * Kalam actually has something to show in it, otherwise the first rendition that
 * does. A rendition can exist with neither lyrics nor a PDF yet (created in the
 * admin but not filled in) — picking that one would silently strand the reader on
 * an empty screen instead of the content another language already has.
 */
export function resolveRendition(
  kalam: Kalam,
  preferred: LanguageCode | undefined,
): KalamRendition | undefined {
  const hasContent = (rendition: KalamRendition): boolean =>
    hasTextMode(rendition) || hasPdfMode(rendition);

  if (preferred) {
    const match = findRendition(kalam, preferred);
    if (match && hasContent(match)) return match;
  }
  return kalam.renditions.find(hasContent) ?? kalam.renditions[0];
}

export function hasPdfMode(rendition: KalamRendition | undefined): boolean {
  return rendition?.pdf != null;
}

export function hasTextMode(rendition: KalamRendition | undefined): boolean {
  return Boolean(rendition?.lyrics?.trim());
}

/** Case- and diacritic-insensitive match across title, author and tags. */
export function matchesKalamQuery(kalam: Kalam, query: string): boolean {
  const needle = normalise(query);
  if (!needle) return true;
  const haystack = [kalam.title, kalam.author, ...(kalam.tags ?? [])].map(normalise);
  return haystack.some((value) => value.includes(needle));
}

export function normalise(value: string): string {
  return value.normalize('NFKD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();
}

/** Alphabetical, ascending — order is not a meaningful concept for Kalam. */
export function sortKalam(items: readonly Kalam[]): Kalam[] {
  return [...items].sort((a, b) => a.title.localeCompare(b.title));
}
