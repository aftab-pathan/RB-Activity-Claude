import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { StorageKeys, zustandStorage } from '@/lib/storage';

/**
 * Tracks which announcement the Home banner has already been dismissed for, and
 * which announcements have been viewed at all.
 *
 * Only the single latest announcement is ever promoted to the banner
 * (`AnnouncementRepository.latest()`), so remembering just its id is enough for
 * `dismissedId`: once the user opens it, the banner disappears until a genuinely
 * different announcement becomes the latest one.
 *
 * `readIds` is separate and open-ended — it backs the announcements list/detail
 * screens' unread highlighting, on-device only (announcements have no per-user
 * backend state), the same pattern `notificationInboxStore` uses for reminders.
 */
type AnnouncementUiState = {
  dismissedId: string | null;
  dismiss: (id: string) => void;
  readIds: string[];
  markRead: (id: string) => void;
  isRead: (id: string) => boolean;
};

export const useAnnouncementUiStore = create<AnnouncementUiState>()(
  persist(
    (set, get) => ({
      dismissedId: null,
      dismiss: (id) => set({ dismissedId: id }),
      readIds: [],
      markRead: (id) =>
        set((state) => (state.readIds.includes(id) ? state : { readIds: [...state.readIds, id] })),
      isRead: (id) => get().readIds.includes(id),
    }),
    {
      name: StorageKeys.dismissedAnnouncement,
      version: 1,
      storage: createJSONStorage(() => zustandStorage),
    },
  ),
);

/** Announcements not yet viewed, out of the given published list. */
export function unreadAnnouncementCount(
  announcementIds: readonly string[],
  readIds: readonly string[],
): number {
  const read = new Set(readIds);
  return announcementIds.reduce((total, id) => total + (read.has(id) ? 0 : 1), 0);
}
