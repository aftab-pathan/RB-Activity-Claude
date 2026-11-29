import { Megaphone } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { FlatList, Pressable, RefreshControl, View } from 'react-native';

import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { OfflineBanner } from '@/components/feedback/OfflineBanner';
import { AppHeader } from '@/components/layout/AppHeader';
import { Screen } from '@/components/layout/Screen';
import { Chip } from '@/components/ui/Chip';
import { Text } from '@/components/ui/Text';
import { ANNOUNCEMENT_KIND_LABELS } from '@/data/models';
import { useAnnouncements } from '@/features/announcements/hooks';
import { formatFullDate } from '@/lib/datetime';
import { useAnnouncementUiStore } from '@/store/announcementStore';
import { useTheme } from '@/theme';

export default function AnnouncementsScreen(): React.JSX.Element {
  const theme = useTheme();
  const router = useRouter();
  const query = useAnnouncements();
  const readIds = useAnnouncementUiStore((state) => state.readIds);
  const markRead = useAnnouncementUiStore((state) => state.markRead);

  return (
    <Screen edges={['left', 'right']}>
      <AppHeader
        title="Announcements"
        subtitle={query.data ? `${query.data.length} published` : undefined}
      />
      <OfflineBanner />

      <FlatList
        data={query.data ?? []}
        keyExtractor={(announcement) => announcement.id}
        contentContainerStyle={{ padding: 16, paddingBottom: 32, gap: 12 }}
        showsVerticalScrollIndicator={false}
        // Virtualization tuning — see (tabs)/index.tsx.
        initialNumToRender={8}
        maxToRenderPerBatch={8}
        windowSize={7}
        removeClippedSubviews
        refreshControl={
          <RefreshControl
            refreshing={query.isRefetching}
            onRefresh={() => void query.refetch()}
            tintColor={theme.colors.primary}
            colors={[theme.colors.primary]}
          />
        }
        renderItem={({ item }) => {
          const unread = !readIds.includes(item.id);
          return (
            <Pressable
              onPress={() => {
                markRead(item.id);
                router.push(`/announcements/${item.id}`);
              }}
              accessibilityRole="button"
              accessibilityLabel={`${ANNOUNCEMENT_KIND_LABELS[item.kind]}: ${item.title}${unread ? ', unread' : ''}`}
              accessibilityHint="Opens the announcement"
              style={({ pressed }) => [
                {
                  padding: 16,
                  borderRadius: theme.radii.lg,
                  borderWidth: unread ? 1.5 : 1,
                  borderColor:
                    unread || item.kind === 'important'
                      ? theme.colors.accentSoft
                      : theme.colors.border,
                  backgroundColor: theme.colors.surface,
                  opacity: pressed ? 0.94 : 1,
                },
                theme.elevation.sm,
              ]}
            >
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 10,
                }}
              >
                <Chip
                  label={ANNOUNCEMENT_KIND_LABELS[item.kind]}
                  tone={item.kind === 'important' ? 'accent' : 'neutral'}
                  style={{ alignSelf: 'flex-start', height: 24 }}
                />
                {unread ? (
                  <View
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: 4,
                      backgroundColor: theme.colors.accent,
                    }}
                  />
                ) : null}
              </View>
              <Text variant="h2" style={{ marginBottom: 6 }}>
                {item.title}
              </Text>
              <Text
                variant="caption"
                color="textMuted"
                numberOfLines={2}
                style={{ lineHeight: 19 }}
              >
                {item.summary}
              </Text>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginTop: 12,
                }}
              >
                <Text variant="caption" color="textFaint">
                  {formatFullDate(item.publishedAt)}
                </Text>
                <Text variant="label" weight="semibold" color="primary">
                  View Details →
                </Text>
              </View>
            </Pressable>
          );
        }}
        ListEmptyComponent={
          query.isPending ? (
            <LoadingState shape="tiles" count={3} />
          ) : query.isError ? (
            <ErrorState error={query.error} onRetry={() => void query.refetch()} />
          ) : (
            <EmptyState
              variant="plain"
              icon={<Megaphone size={24} color={theme.colors.accentInk} strokeWidth={1.6} />}
              title="No announcements yet"
              message="Notices from the markaz will appear here, InshaAllah."
            />
          )
        }
      />
    </Screen>
  );
}
