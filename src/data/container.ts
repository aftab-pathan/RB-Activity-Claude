import { env } from '@/config/env';

import {
  AnnouncementRepository,
  ContactRepository,
  ContentVersionRepository,
  EventRepository,
  KalamRepository,
  LibraryRepository,
  ShijraRepository,
} from './repositories';
import { LocalDataSource } from './sources/local/localDataSource';
import { HttpDataSource } from './sources/http/httpDataSource';
import { SupabaseDataSource } from './sources/supabase/supabaseDataSource';
import type { ContentDataSource } from './sources/types';

/**
 * Composition root.
 *
 * THIS IS THE BACKEND SWITCH. Set `EXPO_PUBLIC_DATA_SOURCE=supabase` (with
 * `EXPO_PUBLIC_SUPABASE_URL` / `EXPO_PUBLIC_SUPABASE_ANON_KEY`) or `http` (with
 * `EXPO_PUBLIC_API_BASE_URL`) and the entire app moves off dummy data. No screen,
 * hook or component imports a data source directly — they all go through the
 * repositories exposed here.
 */

export type Repositories = {
  events: EventRepository;
  kalam: KalamRepository;
  shijra: ShijraRepository;
  library: LibraryRepository;
  announcements: AnnouncementRepository;
  contact: ContactRepository;
  contentVersion: ContentVersionRepository;
};

export function createDataSource(): ContentDataSource {
  if (env.dataSource === 'supabase' && env.supabaseUrl && env.supabaseAnonKey) {
    return SupabaseDataSource.create(env.supabaseUrl, env.supabaseAnonKey);
  }
  if (env.dataSource === 'http' && env.apiBaseUrl) {
    return HttpDataSource.create(env.apiBaseUrl);
  }
  return new LocalDataSource({ latencyMs: __DEV__ ? 450 : 250 });
}

export function createRepositories(source: ContentDataSource = createDataSource()): Repositories {
  return {
    events: new EventRepository(source),
    kalam: new KalamRepository(source),
    shijra: new ShijraRepository(source),
    library: new LibraryRepository(source),
    announcements: new AnnouncementRepository(source),
    contact: new ContactRepository(source),
    contentVersion: new ContentVersionRepository(source),
  };
}

let cached: Repositories | undefined;

/** Process-wide singleton. Tests build their own via `createRepositories(fake)`. */
export function repositories(): Repositories {
  cached ??= createRepositories();
  return cached;
}

/** Test-only escape hatch for injecting fakes. */
export function __setRepositoriesForTesting(next: Repositories | undefined): void {
  cached = next;
}
