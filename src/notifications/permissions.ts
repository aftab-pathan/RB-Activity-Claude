import * as Notifications from 'expo-notifications';
import { Linking, Platform } from 'react-native';

export type PermissionOutcome = 'granted' | 'denied' | 'blocked';

/**
 * Notification permission.
 *
 * The prompt is only ever raised in context — when the user taps "Notify Me" or
 * enables a reminder in Settings — never at first launch. Both stores' review
 * guidelines expect the request to be tied to a user action that explains it.
 */
export async function getPermissionOutcome(): Promise<PermissionOutcome> {
  const settings = await Notifications.getPermissionsAsync();
  if (
    settings.granted ||
    settings.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL
  ) {
    return 'granted';
  }
  return settings.canAskAgain ? 'denied' : 'blocked';
}

export async function ensureNotificationPermission(): Promise<PermissionOutcome> {
  const current = await getPermissionOutcome();
  if (current !== 'denied') return current;

  const requested = await Notifications.requestPermissionsAsync({
    ios: {
      allowAlert: true,
      allowBadge: true,
      allowSound: true,
      // Not requested: critical alerts, provisional, announcements — none are
      // justified for this app and each invites review questions.
    },
  });

  if (requested.granted) return 'granted';
  return requested.canAskAgain ? 'denied' : 'blocked';
}

/** Deep-links to the OS settings page when permission has been permanently refused. */
export async function openSystemNotificationSettings(): Promise<void> {
  if (Platform.OS === 'ios') {
    await Linking.openSettings();
    return;
  }
  await Linking.openSettings();
}
