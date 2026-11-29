import { Asset } from 'expo-asset';
import { Directory, File, Paths } from 'expo-file-system';

import type { MediaSource } from '@/data/models';

import { AppError } from './result';

/**
 * Resolves any `MediaSource` to a local `file://` URI a native viewer can open,
 * downloading and caching remote files exactly once.
 *
 * Bundled assets are unpacked via `expo-asset` (already cached by the OS/bundler).
 * Remote files are downloaded to the app's own sandboxed document directory on
 * first use and served from there afterwards — "store in local storage" without
 * needing `WRITE_EXTERNAL_STORAGE`, which this app deliberately never requests
 * (see `app.config.ts`). Shijra, Kalam PDFs and Library books all share this path.
 */
function cacheDirectory(): Directory {
  const dir = new Directory(Paths.document, 'media-cache');
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
  return dir;
}

function extensionOf(url: string): string {
  const clean = url.split('?')[0]?.split('#')[0] ?? url;
  const match = /\.([a-zA-Z0-9]{2,5})$/.exec(clean);
  return match?.[1] ?? 'pdf';
}

export async function resolveMediaUri(source: MediaSource, cacheKey: string): Promise<string> {
  if (source.kind === 'bundled') {
    try {
      const asset = Asset.fromModule(source.module);
      if (!asset.localUri) await asset.downloadAsync();
      const uri = asset.localUri ?? asset.uri;
      if (!uri) throw new Error('Asset has no URI');
      return uri;
    } catch (error) {
      throw new AppError('unknown', 'The file could not be opened.', { cause: error });
    }
  }

  try {
    const target = new File(cacheDirectory(), `${cacheKey}.${extensionOf(source.url)}`);
    if (target.exists) return target.uri;

    const downloaded = await File.downloadFileAsync(source.url, target, { idempotent: true });
    return downloaded.uri;
  } catch (error) {
    throw new AppError('network', 'The file could not be downloaded. Please try again.', {
      cause: error,
    });
  }
}

/** True when a remote `MediaSource` has already been downloaded to local storage. */
export function isMediaCached(source: MediaSource, cacheKey: string): boolean {
  if (source.kind === 'bundled') return true;
  const target = new File(cacheDirectory(), `${cacheKey}.${extensionOf(source.url)}`);
  return target.exists;
}
