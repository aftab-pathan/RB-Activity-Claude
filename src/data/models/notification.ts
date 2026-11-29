/**
 * The in-app notification inbox.
 *
 * Entries are written locally when a reminder is scheduled or delivered, and — once
 * push is connected — when a push payload arrives. Keeping the inbox local means it
 * still works offline and does not depend on a backend endpoint existing.
 */
export type AppNotificationKind = 'eventReminder' | 'eventUpdate' | 'announcement' | 'kalam' | 'general';

export type AppNotification = {
  readonly id: string;
  readonly kind: AppNotificationKind;
  readonly title: string;
  readonly body: string;
  /** ISO timestamp of when the entry was created or delivered. */
  readonly at: string;
  readonly read: boolean;
  /** Route to open when tapped, e.g. "/event/evt-1". */
  readonly href?: string;
};

export function unreadCount(items: readonly AppNotification[]): number {
  return items.reduce((total, item) => total + (item.read ? 0 : 1), 0);
}
