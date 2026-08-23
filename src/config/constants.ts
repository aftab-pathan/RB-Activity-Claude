/** Values that are product decisions rather than styling or environment. */

/** How long before an event the user is reminded. Product rule: 30 minutes. */
export const REMINDER_LEAD_MINUTES = 30;

/** Android notification channels. Declared once, created at boot. */
export const NOTIFICATION_CHANNELS = {
  eventReminders: 'event-reminders',
  announcements: 'announcements',
  kalam: 'kalam-updates',
} as const;

export type NotificationChannelId =
  (typeof NOTIFICATION_CHANNELS)[keyof typeof NOTIFICATION_CHANNELS];

/** How long cached content is considered fresh before a background refetch. */
export const QUERY_STALE_TIME_MS = 5 * 60 * 1000;

/** How long cached content survives on disk so the app opens usefully offline. */
export const QUERY_CACHE_TIME_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Stale time for content that essentially never changes once fetched (Shijra
 * Sharif). It is fetched once per install and then read from the persisted cache
 * indefinitely — no background refetch, no repeated network/API hit — until the
 * app is reinstalled or the cache is manually cleared. See `useShijraDocuments`.
 */
export const QUERY_STALE_TIME_STATIC_MS = Infinity;

/** Debounce applied to search fields. */
export const SEARCH_DEBOUNCE_MS = 200;

export const APP_TAGLINE = 'Connecting Hearts · Preserving Traditions · Spreading Khair';
