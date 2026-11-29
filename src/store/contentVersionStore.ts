import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { StorageKeys, zustandStorage } from '@/lib/storage';

/**
 * The last content version seen per content type, so `useContentVersionSync`
 * can tell "changed since I last checked" from "changed since the app opened" —
 * persisted so a version bump that happened while the app was closed is still
 * caught (and invalidated) on the very first check after relaunch, not silently
 * adopted as the new baseline.
 */
type ContentVersionState = {
  seen: Record<string, string>;
  setSeen: (contentType: string, version: string) => void;
  /**
   * The ids last observed for a content type that can grow a "new item" local
   * notification (announcements, kalam) — see `useContentVersionSync`. `undefined`
   * for a type means "no baseline yet", which is how a fresh install (or a device
   * upgrading from a build before this existed) is told apart from a genuine
   * addition: the first sighting only seeds the baseline, it never notifies.
   */
  knownIds: Record<string, string[]>;
  setKnownIds: (contentType: string, ids: string[]) => void;
};

export const useContentVersionStore = create<ContentVersionState>()(
  persist(
    (set) => ({
      seen: {},
      setSeen: (contentType, version) =>
        set((state) => ({ seen: { ...state.seen, [contentType]: version } })),
      knownIds: {},
      setKnownIds: (contentType, ids) =>
        set((state) => ({ knownIds: { ...state.knownIds, [contentType]: ids } })),
    }),
    {
      name: StorageKeys.contentVersions,
      version: 1,
      storage: createJSONStorage(() => zustandStorage),
    },
  ),
);
