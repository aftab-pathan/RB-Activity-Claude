import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { LanguageCode } from '@/data/models';
import { READER_FONT, clampReaderFontSize } from '@/theme/typography';
import { StorageKeys, zustandStorage } from '@/lib/storage';

export type ThemeMode = 'light' | 'dark' | 'system';

export type NotificationPreferences = {
  /** "Notify Me" reminders 30 minutes before a program. */
  eventReminders: boolean;
  announcements: boolean;
  kalamUpdates: boolean;
};

type SettingsState = {
  themeMode: ThemeMode;
  /** Body size for Kalam lyrics and other long-form reading, in points. */
  readerFontSize: number;
  /** Which Kalam language opens by default. */
  preferredKalamLanguage: LanguageCode;
  /** UI language. Only English ships today; the setting exists so adding more is additive. */
  appLanguage: LanguageCode;
  notifications: NotificationPreferences;
  hydrated: boolean;

  setThemeMode: (mode: ThemeMode) => void;
  setReaderFontSize: (size: number) => void;
  increaseReaderFontSize: () => void;
  decreaseReaderFontSize: () => void;
  resetReaderFontSize: () => void;
  setPreferredKalamLanguage: (language: LanguageCode) => void;
  setAppLanguage: (language: LanguageCode) => void;
  setNotificationPreference: (key: keyof NotificationPreferences, value: boolean) => void;
  markHydrated: () => void;
};

const DEFAULTS = {
  themeMode: 'system' as ThemeMode,
  readerFontSize: READER_FONT.default,
  preferredKalamLanguage: 'ur-Latn' as LanguageCode,
  appLanguage: 'en' as LanguageCode,
  notifications: { eventReminders: true, announcements: true, kalamUpdates: false },
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set, get) => ({
      ...DEFAULTS,
      hydrated: false,

      setThemeMode: (themeMode) => set({ themeMode }),
      setReaderFontSize: (size) => set({ readerFontSize: clampReaderFontSize(size) }),
      increaseReaderFontSize: () =>
        set({ readerFontSize: clampReaderFontSize(get().readerFontSize + READER_FONT.step) }),
      decreaseReaderFontSize: () =>
        set({ readerFontSize: clampReaderFontSize(get().readerFontSize - READER_FONT.step) }),
      resetReaderFontSize: () => set({ readerFontSize: READER_FONT.default }),
      setPreferredKalamLanguage: (preferredKalamLanguage) => set({ preferredKalamLanguage }),
      setAppLanguage: (appLanguage) => set({ appLanguage }),
      setNotificationPreference: (key, value) =>
        set({ notifications: { ...get().notifications, [key]: value } }),
      markHydrated: () => set({ hydrated: true }),
    }),
    {
      name: StorageKeys.settings,
      version: 1,
      storage: createJSONStorage(() => zustandStorage),
      partialize: (state) => ({
        themeMode: state.themeMode,
        readerFontSize: state.readerFontSize,
        preferredKalamLanguage: state.preferredKalamLanguage,
        appLanguage: state.appLanguage,
        notifications: state.notifications,
      }),
      // `hydrated` is not persisted; it flips once rehydration finishes so the
      // splash can hold until the saved theme is known and avoid a flash of the
      // wrong colour scheme on cold start.
      onRehydrateStorage: () => () => {
        useSettingsStore.getState().markHydrated();
      },
    },
  ),
);

export const selectReaderFontSize = (state: SettingsState): number => state.readerFontSize;
export const selectThemeMode = (state: SettingsState): ThemeMode => state.themeMode;
