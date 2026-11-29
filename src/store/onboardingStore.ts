import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { StorageKeys, zustandStorage } from '@/lib/storage';

type OnboardingState = {
  completed: boolean;
  hydrated: boolean;
  /**
   * Whether the notification permission prompt has already been shown. Both stores
   * ask once, in context, rather than at first launch — which is what both
   * platforms' review guidelines expect.
   */
  askedForNotifications: boolean;

  complete: () => void;
  reset: () => void;
  markAskedForNotifications: () => void;
  markHydrated: () => void;
};

export const useOnboardingStore = create<OnboardingState>()(
  persist(
    (set) => ({
      completed: false,
      hydrated: false,
      askedForNotifications: false,

      complete: () => set({ completed: true }),
      reset: () => set({ completed: false, askedForNotifications: false }),
      markAskedForNotifications: () => set({ askedForNotifications: true }),
      markHydrated: () => set({ hydrated: true }),
    }),
    {
      name: StorageKeys.onboarding,
      version: 1,
      storage: createJSONStorage(() => zustandStorage),
      partialize: ({ completed, askedForNotifications }) => ({ completed, askedForNotifications }),
      onRehydrateStorage: () => () => {
        useOnboardingStore.getState().markHydrated();
      },
    },
  ),
);
