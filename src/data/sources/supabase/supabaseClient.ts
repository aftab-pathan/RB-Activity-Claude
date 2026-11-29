import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * A single, lazily-created Supabase client for the process.
 *
 * The app has no user accounts, so the client is intentionally stateless: no
 * session persistence, no token auto-refresh, nothing written to storage. Every
 * request goes out with the public anon key and is scoped by the RLS policies
 * defined in the database, not by a logged-in identity.
 */
let cached: SupabaseClient | undefined;

export function getSupabaseClient(url: string, anonKey: string): SupabaseClient {
  cached ??= createClient(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
  return cached;
}

/** Test-only escape hatch, mirroring `container.ts`'s `__setRepositoriesForTesting`. */
export function __resetSupabaseClientForTesting(): void {
  cached = undefined;
}
