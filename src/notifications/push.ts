import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { createDataSource } from '@/data/container';
import { useSettingsStore } from '@/store/settingsStore';

import { getPermissionOutcome } from './permissions';

/**
 * Push registration — the seam for server-driven notifications.
 *
 * Call `registerForPushNotifications()` any time permission or the user's
 * per-category preferences could have changed (onboarding, a Settings toggle, the
 * per-event "Notify Me" flow, or app boot) — it's cheap and safe to call often,
 * since it no-ops on a simulator or without permission and never throws. It sends
 * the device's current preferences along with the token, because `devices` rows
 * are anonymous: that upsert is the only place a per-device preference can live,
 * and it's what the server-side push fan-out (`supabase/functions/push-fanout`)
 * filters on. Pushes carry the same `NotificationPayload` shape local reminders
 * do, so the foreground handler and tap-routing already work for them.
 */
export async function registerForPushNotifications(): Promise<string | null> {
  // Simulators and emulators cannot receive push tokens.
  if (!Device.isDevice) return null;
  if ((await getPermissionOutcome()) !== 'granted') return null;

  const projectId = Constants.expoConfig?.extra?.eas?.projectId as string | undefined;
  if (!projectId) {
    console.warn('[push] no EAS project id configured; skipping token registration');
    return null;
  }

  try {
    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
    const prefs = useSettingsStore.getState().notifications;
    await createDataSource().registerPushToken(
      token,
      Platform.OS === 'ios' ? 'ios' : 'android',
      prefs,
    );
    return token;
  } catch (error) {
    console.warn('[push] could not obtain a push token', error);
    return null;
  }
}
