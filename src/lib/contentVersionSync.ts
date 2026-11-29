import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import * as Notifications from 'expo-notifications';

import { NOTIFICATION_CHANNELS } from '@/config/constants';
import { repositories } from '@/data/container';
import { queryKeys } from '@/data/queryKeys';
import { getPermissionOutcome } from '@/notifications/permissions';
import type { NotificationPayload } from '@/notifications/types';
import { useContentVersionStore } from '@/store/contentVersionStore';
import { useSettingsStore } from '@/store/settingsStore';

/** How often the version signal itself is allowed to go stale before refetching. */
const CONTENT_VERSION_STALE_TIME_MS = 30 * 1000;

/**
 * Maps a `content_versions` row to the cache keys that content type owns.
 * `invalidateQueries` matches by prefix, so each entry here also covers that
 * type's derived queries (e.g. `kalam` covers `pdf-uri` too) — a changed
 * rendition re-validates its resolved PDF URI the same way a changed list entry
 * re-validates the list, see `KalamRepository.resolveUri`.
 */
const INVALIDATION_KEYS: Record<string, readonly unknown[]> = {
  events: queryKeys.events.all,
  kalam: queryKeys.kalam.all,
  books: queryKeys.library.all,
  announcements: queryKeys.announcements.all,
  shijra: queryKeys.shijra.all,
};

/**
 * Content types that can raise a local "something new was added" notification —
 * gated by the matching Settings toggle (`announcements` / `kalamUpdates`). Event
 * reminders are deliberately not here: those are scheduled per-event from "Notify
 * Me" (see `notifications/scheduler.ts`), not from this generic content-changed
 * signal.
 */
const NOTIFIABLE_TYPES = ['announcements', 'kalam'] as const;
type NotifiableType = (typeof NOTIFIABLE_TYPES)[number];

function isNotifiableType(value: string): value is NotifiableType {
  return (NOTIFIABLE_TYPES as readonly string[]).includes(value);
}

async function fetchNotifiableItems(
  type: NotifiableType,
): Promise<{ id: string; title: string }[]> {
  return type === 'announcements'
    ? repositories().announcements.list()
    : repositories().kalam.list();
}

/**
 * Presents one local notification summarising the newly-added items, honouring
 * the user's per-category preference and current OS permission — this never
 * itself prompts for permission, only "Notify Me" and the Settings toggle do
 * that, per the app's notification-permission policy.
 */
async function presentNewContentNotification(
  type: NotifiableType,
  items: readonly { id: string; title: string }[],
): Promise<void> {
  const prefs = useSettingsStore.getState().notifications;
  const allowed = type === 'announcements' ? prefs.announcements : prefs.kalamUpdates;
  if (!allowed) return;
  if ((await getPermissionOutcome()) !== 'granted') return;

  const count = items.length;
  const first = items[0];
  const titles = items.slice(0, 3).map((item) => item.title);
  const channelId =
    type === 'announcements' ? NOTIFICATION_CHANNELS.announcements : NOTIFICATION_CHANNELS.kalam;

  const title =
    type === 'announcements'
      ? count === 1
        ? 'New announcement'
        : `${count} new announcements`
      : count === 1
        ? 'New Kalam added'
        : `${count} new Kalam added`;

  const href =
    count === 1 && first
      ? type === 'announcements'
        ? `/announcements/${first.id}`
        : `/kalam/${first.id}`
      : type === 'announcements'
        ? '/announcements'
        : '/(tabs)/kalam';

  const payload: NotificationPayload = {
    kind: type === 'announcements' ? 'announcement' : 'kalam',
    href,
  };

  await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body: titles.join(', '),
      data: payload as unknown as Record<string, unknown>,
      sound: 'default',
    },
    // A channel-only trigger delivers immediately (see `ChannelAwareTriggerInput`)
    // — this is a "just happened" alert, not something scheduled for later.
    trigger: { channelId },
  });
}

/**
 * Diffs the freshest list for a notifiable content type against the ids last
 * seen, and raises one notification for whatever is genuinely new. The very
 * first time a type is seen (no baseline yet — a fresh install, or a device
 * upgrading from a build before this existed) only seeds the baseline: existing
 * content must never be reported as "new".
 */
async function checkForNewContent(type: NotifiableType): Promise<void> {
  const knownIds = useContentVersionStore.getState().knownIds[type];
  const items = await fetchNotifiableItems(type);
  const currentIds = items.map((item) => item.id);

  if (knownIds) {
    const newItems = items.filter((item) => !knownIds.includes(item.id));
    if (newItems.length > 0) await presentNewContentNotification(type, newItems);
  }

  useContentVersionStore.getState().setKnownIds(type, currentIds);
}

/**
 * The active half of the caching strategy: everything else in the app is
 * stale-while-revalidate on a timer (`QUERY_STALE_TIME_MS` + focus/reconnect —
 * see `subscribeToAppEnvironment`), which is fine for "eventually consistent"
 * but doesn't promptly reflect an admin edit. This hook polls a cheap
 * per-content-type "did anything change" signal on the same foreground/reconnect
 * triggers (it's a plain query, so it inherits `refetchOnWindowFocus` /
 * `refetchOnReconnect` from the default query options) and, when a type's
 * version has moved since last seen, invalidates just that type's cache —
 * triggering an immediate background refetch instead of waiting out the normal
 * staleness window.
 *
 * A no-op wherever the data source doesn't implement `getContentVersions`
 * (bundled local content, which never changes; the HTTP backend, until it adds
 * this) — see `ContentVersionRepository`.
 */
export function useContentVersionSync(): void {
  const queryClient = useQueryClient();
  const seen = useContentVersionStore((state) => state.seen);
  const setSeen = useContentVersionStore((state) => state.setSeen);

  const { data } = useQuery({
    queryKey: queryKeys.contentVersions.all,
    queryFn: ({ signal }) => repositories().contentVersion.get(signal),
    staleTime: CONTENT_VERSION_STALE_TIME_MS,
    // This is a best-effort freshness signal, not user-facing content — a failed
    // check must never surface as an error state or retry loop anywhere.
    retry: 0,
  });

  useEffect(() => {
    if (!data) return;
    for (const [contentType, version] of Object.entries(data)) {
      if (!version || seen[contentType] === version) continue;
      const keys = INVALIDATION_KEYS[contentType];
      if (keys) void queryClient.invalidateQueries({ queryKey: keys });
      // Best-effort: a new-content notification must never block cache
      // invalidation or crash the sync loop over something like a permission
      // check failing.
      if (isNotifiableType(contentType))
        void checkForNewContent(contentType).catch(() => undefined);
      setSeen(contentType, version);
    }
  }, [data, seen, setSeen, queryClient]);
}
