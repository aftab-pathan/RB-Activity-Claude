import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { AppNotification } from '@/data/models';
import { StorageKeys, zustandStorage } from '@/lib/storage';

/**
 * The in-app notification list.
 *
 * Written locally when a reminder is set or delivered, and — once push is wired up —
 * when a push payload arrives while the app is running. Keeping it on-device means
 * the inbox works offline and needs no backend endpoint.
 */
const MAX_ENTRIES = 100;

type InboxState = {
  items: AppNotification[];
  add: (item: AppNotification) => void;
  markRead: (id: string) => void;
  markAllRead: () => void;
  remove: (id: string) => void;
  clear: () => void;
  unread: () => number;
};

export const useNotificationInboxStore = create<InboxState>()(
  persist(
    (set, get) => ({
      items: [],

      add: (item) =>
        set((state) => ({
          items: [item, ...state.items.filter((existing) => existing.id !== item.id)].slice(
            0,
            MAX_ENTRIES,
          ),
        })),
      markRead: (id) =>
        set((state) => ({
          items: state.items.map((item) => (item.id === id ? { ...item, read: true } : item)),
        })),
      markAllRead: () =>
        set((state) => ({ items: state.items.map((item) => ({ ...item, read: true })) })),
      remove: (id) => set((state) => ({ items: state.items.filter((item) => item.id !== id) })),
      clear: () => set({ items: [] }),
      unread: () => get().items.reduce((total, item) => total + (item.read ? 0 : 1), 0),
    }),
    {
      name: StorageKeys.readNotifications,
      version: 1,
      storage: createJSONStorage(() => zustandStorage),
    },
  ),
);
