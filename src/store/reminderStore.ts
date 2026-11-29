import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { StorageKeys, zustandStorage } from '@/lib/storage';

/**
 * Which events the user has asked to be reminded about.
 *
 * The store holds only the bookkeeping — the OS holds the actual scheduled
 * notification. `notificationId` is what lets us cancel or reschedule when the
 * event moves or the user turns the reminder off.
 */
export type Reminder = {
  eventId: string;
  /** Identifier returned by the OS scheduler, used to cancel. */
  notificationId: string;
  /** ISO instant the reminder will fire (event start minus the lead time). */
  fireAt: string;
  /** ISO instant the event starts; used to detect a rescheduled event. */
  eventStartsAt: string;
};

type ReminderState = {
  reminders: Record<string, Reminder>;
  hydrated: boolean;

  add: (reminder: Reminder) => void;
  remove: (eventId: string) => void;
  get: (eventId: string) => Reminder | undefined;
  has: (eventId: string) => boolean;
  all: () => Reminder[];
  clear: () => void;
  markHydrated: () => void;
};

export const useReminderStore = create<ReminderState>()(
  persist(
    (set, get) => ({
      reminders: {},
      hydrated: false,

      add: (reminder) =>
        set((state) => ({ reminders: { ...state.reminders, [reminder.eventId]: reminder } })),
      remove: (eventId) =>
        set((state) => {
          const { [eventId]: _removed, ...rest } = state.reminders;
          return { reminders: rest };
        }),
      get: (eventId) => get().reminders[eventId],
      has: (eventId) => Boolean(get().reminders[eventId]),
      all: () => Object.values(get().reminders),
      clear: () => set({ reminders: {} }),
      markHydrated: () => set({ hydrated: true }),
    }),
    {
      name: StorageKeys.reminders,
      version: 1,
      storage: createJSONStorage(() => zustandStorage),
      partialize: ({ reminders }) => ({ reminders }),
      onRehydrateStorage: () => () => {
        useReminderStore.getState().markHydrated();
      },
    },
  ),
);
