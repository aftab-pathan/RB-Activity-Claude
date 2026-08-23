/**
 * Where a media file lives.
 *
 * Bundled assets ship inside the app binary and always work offline; remote assets
 * are fetched and cached. Modelling both as one union means a Kalam sheet, a book
 * cover or a Shijra PDF can move from the bundle to the CDN — or back — without any
 * change to the components that render it.
 */
export type MediaSource =
  | { readonly kind: 'bundled'; readonly module: number }
  | { readonly kind: 'remote'; readonly url: string };

export const bundled = (module: number): MediaSource => ({ kind: 'bundled', module });
export const remote = (url: string): MediaSource => ({ kind: 'remote', url });

/** Narrows a `MediaSource` to the shape `expo-image` / `Image` expect for a source. */
export function toImageSource(source: MediaSource): number | { uri: string } {
  return source.kind === 'bundled' ? source.module : { uri: source.url };
}
