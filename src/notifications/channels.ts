import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { NOTIFICATION_CHANNELS } from '@/config/constants';
import { palette } from '@/theme/tokens';

/**
 * Android notification channels.
 *
 * Channels must exist before the first notification is posted, and users manage
 * them per-channel in system settings — which is why reminders, announcements and
 * Kalam updates are separate rather than one catch-all channel.
 */
export async function configureNotificationChannels(): Promise<void> {
  if (Platform.OS !== 'android') return;

  await Notifications.setNotificationChannelAsync(NOTIFICATION_CHANNELS.eventReminders, {
    name: 'Event reminders',
    description: 'Reminders 30 minutes before a program you asked to be notified about.',
    importance: Notifications.AndroidImportance.HIGH,
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    lightColor: palette.gold,
    vibrationPattern: [0, 250, 250, 250],
    showBadge: true,
  });

  await Notifications.setNotificationChannelAsync(NOTIFICATION_CHANNELS.announcements, {
    name: 'Announcements',
    description: 'Notices published by the markaz.',
    importance: Notifications.AndroidImportance.DEFAULT,
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    lightColor: palette.gold,
    showBadge: true,
  });

  await Notifications.setNotificationChannelAsync(NOTIFICATION_CHANNELS.kalam, {
    name: 'New Kalam',
    description: 'When kalam or translations are added to the collection.',
    importance: Notifications.AndroidImportance.LOW,
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    showBadge: false,
  });
}
