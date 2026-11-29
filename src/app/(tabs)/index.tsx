import { CalendarDays } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { AnnouncementBanner } from '@/components/announcements/AnnouncementBanner';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { OfflineBanner } from '@/components/feedback/OfflineBanner';
import { EventCard } from '@/components/events/EventCard';
import { HomeHeader } from '@/components/layout/HomeHeader';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Text } from '@/components/ui/Text';
import type { EventStatus } from '@/data/models';
import { useAnnouncements, useLatestAnnouncement } from '@/features/announcements/hooks';
import { useEvents } from '@/features/events/hooks';
import { countWithinWeek, pluralise } from '@/lib/datetime';
import { unreadAnnouncementCount, useAnnouncementUiStore } from '@/store/announcementStore';
import { useNotificationInboxStore } from '@/store/notificationInboxStore';
import { useTheme } from '@/theme';

const SEGMENTS = [
  { value: 'upcoming' as const, label: 'Upcoming' },
  { value: 'past' as const, label: 'Past' },
];

/**
 * Home.
 *
 * Every program is listed regardless of the city it is held in — there is no
 * community or location scoping. `useEventCities()` already exposes the data a
 * future location filter would need; adding it here is a UI change only.
 */
export default function HomeScreen(): React.JSX.Element {
  const theme = useTheme();
  const router = useRouter();
  const [status, setStatus] = useState<EventStatus>('upcoming');

  const events = useEvents(status);
  const announcement = useLatestAnnouncement();
  const announcements = useAnnouncements();
  const unread = useNotificationInboxStore((state) =>
    state.items.reduce((total, item) => total + (item.read ? 0 : 1), 0),
  );
  const dismissedAnnouncementId = useAnnouncementUiStore((state) => state.dismissedId);
  const dismissAnnouncement = useAnnouncementUiStore((state) => state.dismiss);
  const readAnnouncementIds = useAnnouncementUiStore((state) => state.readIds);
  const showAnnouncement =
    announcement.data != null && announcement.data.id !== dismissedAnnouncementId;
  const unreadAnnouncements = unreadAnnouncementCount(
    (announcements.data ?? []).map((item) => item.id),
    readAnnouncementIds,
  );

  const onRefresh = useCallback(() => {
    void events.refetch();
    void announcement.refetch();
  }, [announcement, events]);

  const thisWeek = countWithinWeek((events.data ?? []).map((event) => event.startsAt));
  const subtitle =
    status === 'upcoming'
      ? thisWeek > 0
        ? `${pluralise(thisWeek, 'program')} this week`
        : 'No programs in the next seven days'
      : pluralise(events.data?.length ?? 0, 'past program');

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <HomeHeader
        onOpenNotifications={() => router.push('/notifications')}
        hasUnread={unread > 0}
        unreadCount={unread}
        onOpenAnnouncements={() => router.push('/announcements')}
        hasUnreadAnnouncements={unreadAnnouncements > 0}
      />
      <OfflineBanner />

      <FlatList
        data={events.data ?? []}
        keyExtractor={(event) => event.id}
        contentContainerStyle={{ padding: 18, paddingBottom: 32, gap: 15 }}
        showsVerticalScrollIndicator={false}
        // Virtualization tuning: only a small window around the viewport is ever
        // mounted, so scroll performance stays flat as the list grows well past
        // today's dummy/fixture size — no pagination UI needed.
        initialNumToRender={8}
        maxToRenderPerBatch={8}
        windowSize={7}
        removeClippedSubviews
        refreshControl={
          <RefreshControl
            refreshing={events.isRefetching}
            onRefresh={onRefresh}
            tintColor={theme.colors.primary}
            colors={[theme.colors.primary]}
          />
        }
        ListHeaderComponent={
          <View style={{ gap: 22, marginBottom: 7 }}>
            {showAnnouncement && announcement.data ? (
              <AnnouncementBanner
                announcement={announcement.data}
                onPress={() => {
                  dismissAnnouncement(announcement.data!.id);
                  router.push(`/announcements/${announcement.data!.id}`);
                }}
              />
            ) : null}

            <View
              style={{
                flexDirection: 'row',
                alignItems: 'flex-end',
                justifyContent: 'space-between',
                gap: 12,
              }}
            >
              <View style={{ flex: 1 }}>
                <Text variant="h2" accessibilityRole="header">
                  {status === 'upcoming' ? 'Upcoming Events' : 'Past Events'}
                </Text>
                <Text variant="caption" color="textMuted" style={{ marginTop: 3 }}>
                  {subtitle}
                </Text>
              </View>
              <SegmentedControl
                segments={SEGMENTS}
                value={status}
                onChange={setStatus}
                accessibilityLabel="Filter events"
              />
            </View>
          </View>
        }
        renderItem={({ item, index }) => (
          <Animated.View entering={FadeIn.delay(Math.min(index, 6) * 40).duration(260)}>
            <EventCard event={item} onPress={() => router.push(`/event/${item.id}`)} />
          </Animated.View>
        )}
        ListEmptyComponent={
          events.isPending ? (
            <LoadingState shape="cards" count={3} />
          ) : events.isError ? (
            <ErrorState
              error={events.error}
              onRetry={() => {
                void events.refetch();
              }}
            />
          ) : (
            <EmptyState
              icon={<CalendarDays size={24} color={theme.colors.accentInk} strokeWidth={1.6} />}
              title={status === 'upcoming' ? 'No Upcoming Events' : 'No Past Events'}
              message={
                status === 'upcoming'
                  ? 'New programs will appear here as soon as they are announced, InshaAllah.'
                  : 'Completed activities will be preserved here, InshaAllah.'
              }
            />
          )
        }
      />
    </View>
  );
}
