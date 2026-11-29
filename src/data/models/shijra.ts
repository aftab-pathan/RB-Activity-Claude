import type { LanguageCode } from './language';
import type { MediaSource } from './media';

/**
 * The Shijra Sharif — the chain of the Silsila — published as a PDF per language.
 *
 * `source` is a `MediaSource` so a document can move from the app bundle to remote
 * storage without any change to the viewer: the viewer asks the repository to
 * resolve a source into a local file URI and renders whatever comes back.
 */

export type ShijraDocument = {
  readonly id: string;
  readonly language: LanguageCode;
  readonly title: string;
  readonly description: string;
  readonly pageCount: number;
  readonly source: MediaSource;
  /** Bumped by the backend when the file changes, so caches can be invalidated. */
  readonly revision?: string;
};

export function isBundled(
  source: MediaSource,
): source is Extract<MediaSource, { kind: 'bundled' }> {
  return source.kind === 'bundled';
}
