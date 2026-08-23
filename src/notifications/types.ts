/**
 * The payload carried on every notification the app sends or receives.
 *
 * It is deliberately small and route-shaped: the tap handler turns `href` into a
 * navigation, so a push notification from the future backend can open any screen
 * without a client release, as long as it sets a valid route.
 */
export type NotificationPayload = {
  kind: 'eventReminder' | 'eventUpdate' | 'announcement' | 'kalam' | 'general';
  /** An expo-router path, e.g. "/event/evt-halqa-surat". */
  href?: string;
  eventId?: string;
  announcementId?: string;
};

export function isNotificationPayload(value: unknown): value is NotificationPayload {
  if (typeof value !== 'object' || value === null) return false;
  const kind = (value as { kind?: unknown }).kind;
  return (
    kind === 'eventReminder' ||
    kind === 'eventUpdate' ||
    kind === 'announcement' ||
    kind === 'kalam' ||
    kind === 'general'
  );
}
