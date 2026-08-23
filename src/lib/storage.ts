import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Thin, typed wrapper over AsyncStorage.
 *
 * Everything persisted by the app goes through here so that (a) keys live in one
 * namespace and (b) swapping the engine later — for example to `expo-sqlite/kv-store`
 * or to encrypted storage for anything sensitive — is a single-file change.
 *
 * NOTE: AsyncStorage is unencrypted. Nothing secret may be written through it.
 * If credentials are ever introduced, use `expo-secure-store` instead.
 */

const NAMESPACE = 'rabbani';

export const StorageKeys = {
  settings: `${NAMESPACE}:settings`,
  reminders: `${NAMESPACE}:reminders`,
  onboarding: `${NAMESPACE}:onboarding`,
  queryCache: `${NAMESPACE}:query-cache`,
  readNotifications: `${NAMESPACE}:read-notifications`,
  dismissedAnnouncement: `${NAMESPACE}:dismissed-announcement`,
  contentVersions: `${NAMESPACE}:content-versions`,
} as const;

export type StorageKey = (typeof StorageKeys)[keyof typeof StorageKeys];

export const storage = {
  async getItem(key: string): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(key);
    } catch (error) {
      console.warn(`[storage] failed to read "${key}"`, error);
      return null;
    }
  },

  async setItem(key: string, value: string): Promise<void> {
    try {
      await AsyncStorage.setItem(key, value);
    } catch (error) {
      console.warn(`[storage] failed to write "${key}"`, error);
    }
  },

  async removeItem(key: string): Promise<void> {
    try {
      await AsyncStorage.removeItem(key);
    } catch (error) {
      console.warn(`[storage] failed to remove "${key}"`, error);
    }
  },

  async getJSON<T>(key: string, fallback: T): Promise<T> {
    const raw = await storage.getItem(key);
    if (raw == null) return fallback;
    try {
      return JSON.parse(raw) as T;
    } catch {
      await storage.removeItem(key);
      return fallback;
    }
  },

  async setJSON<T>(key: string, value: T): Promise<void> {
    await storage.setItem(key, JSON.stringify(value));
  },
};

/** Zustand `persist` adapter backed by the wrapper above. */
export const zustandStorage = {
  getItem: (name: string) => storage.getItem(name),
  setItem: (name: string, value: string) => storage.setItem(name, value),
  removeItem: (name: string) => storage.removeItem(name),
};
