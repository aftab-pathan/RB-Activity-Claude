import * as Notifications from 'expo-notifications';

import { useNotificationInboxStore } from '@/store/notificationInboxStore';
import { useSettingsStore } from '@/store/settingsStore';

import { configureNotificationChannels } from './channels';
import { isNotificationPayload, type NotificationPayload } from './types';

/**
 * Foreground presentation and delivery bookkeeping.
 *
 * The handler respects the user's per-category preferences: a notification whose
 * category has been switched off in Settings is suppressed rather than shown, which
 * keeps the toggles honest even for pushes the server decided to send.
 */
export function configureNotificationHandler(): void {
  Notifications.setNotificationHandler({
    async handleNotification(notification) {
      const payload = notification.request.content.data;
      const prefs = useSettingsStore.getState().notifications;

      const allowed = !isNotificationPayload(payload)
        ? true
        : payload.kind === 'eventReminder' || payload.kind === 'eventUpdate'
          ? prefs.eventReminders
          : payload.kind === 'announcement'
            ? prefs.announcements
            : payload.kind === 'kalam'
              ? prefs.kalamUpdates
              : true;

      return {
        shouldShowBanner: allowed,
        shouldShowList: allowed,
        shouldPlaySound: allowed,
        shouldSetBadge: allowed,
      };
    },
  });
}

/** Records delivered notifications in the in-app inbox. Returns an unsubscribe. */
export function subscribeToDeliveredNotifications(): () => void {
  const subscription = Notifications.addNotificationReceivedListener((notification) => {
    const { title, body, data } = notification.request.content;
    const payload: NotificationPayload | undefined = isNotificationPayload(data) ? data : undefined;

    useNotificationInboxStore.getState().add({
      id: notification.request.identifier,
      kind: payload?.kind ?? 'general',
      title: title ?? 'Rabbani Activities',
      body: body ?? '',
      at: new Date().toISOString(),
      read: false,
      ...(payload?.href ? { href: payload.href } : {}),
    });
  });

  return () => subscription.remove();
}

/**
 * Routes a notification tap. Returns an unsubscribe.
 *
 * `navigate` is injected rather than imported so this module stays testable and
 * free of a router dependency.
 */
export function subscribeToNotificationTaps(navigate: (href: string) => void): () => void {
  const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
    const data = response.notification.request.content.data;
    if (!isNotificationPayload(data)) return;

    useNotificationInboxStore.getState().markRead(response.notification.request.identifier);
    if (data.href) navigate(data.href);
  });

  return () => subscription.remove();
}

/** One-time boot: channels + foreground handler. Safe to call more than once. */
export async function initialiseNotifications(): Promise<void> {
  configureNotificationHandler();
  await configureNotificationChannels();
}
