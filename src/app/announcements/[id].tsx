import { ArrowRight } from 'lucide-react-native';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { QueryBoundary } from '@/components/feedback/QueryBoundary';
import { AppHeader } from '@/components/layout/AppHeader';
import { Screen } from '@/components/layout/Screen';
import { Chip } from '@/components/ui/Chip';
import { RichHtmlText } from '@/components/ui/RichHtmlText';
import { Text } from '@/components/ui/Text';
import { ANNOUNCEMENT_KIND_LABELS, toImageSource } from '@/data/models';
import { useAnnouncement } from '@/features/announcements/hooks';
import { useExternalLink } from '@/hooks/useExternalLink';
import { formatFullDate } from '@/lib/datetime';
import { useAnnouncementUiStore } from '@/store/announcementStore';
import { useTheme } from '@/theme';

export default function AnnouncementDetailScreen(): React.JSX.Element {
  const theme = useTheme();
  const router = useRouter();
  const openLink = useExternalLink();
  const { id } = useLocalSearchParams<{ id: string }>();

  const query = useAnnouncement(id);
  const markRead = useAnnouncementUiStore((state) => state.markRead);

  // Opening the detail screen (including via a deep link that skips the list) is
  // the read receipt.
  useEffect(() => {
    if (id) markRead(id);
  }, [id, markRead]);

  return (
    <Screen edges={['left', 'right']}>
      <AppHeader
        title="Announcement"
        subtitle={query.data ? `Published ${formatFullDate(query.data.publishedAt)}` : undefined}
      />

      <QueryBoundary query={query} loading={{ shape: 'article', count: 5 }}>
        {(announcement) => (
          <ScrollView
            contentContainerStyle={{ padding: 18, paddingBottom: 40 }}
            showsVerticalScrollIndicator={false}
          >
            <Chip
              label={ANNOUNCEMENT_KIND_LABELS[announcement.kind]}
              tone="accent"
              style={{ alignSelf: 'flex-start', height: 24, marginBottom: 14 }}
            />

            <Text variant="h1" style={{ marginBottom: 8 }} accessibilityRole="header">
              {announcement.title}
            </Text>
            <Text variant="caption" color="textMuted" style={{ marginBottom: 18 }}>
              Published {formatFullDate(announcement.publishedAt)}
            </Text>

            {announcement.image ? (
              <Image
                source={toImageSource(announcement.image)}
                contentFit="cover"
                transition={200}
                style={{
                  width: '100%',
                  aspectRatio: 16 / 9,
                  borderRadius: theme.radii.lg,
                  marginBottom: 18,
                }}
                accessibilityIgnoresInvertColors
              />
            ) : null}

            <RichHtmlText
              variant="callout"
              color="textSoft"
              style={{ lineHeight: 26 }}
              paragraphGap={14}
            >
              {announcement.body}
            </RichHtmlText>

            <View style={{ gap: 10, marginTop: 24 }}>
              {announcement.link ? (
                <Pressable
                  onPress={() =>
                    void openLink(announcement.link?.url as string, announcement.link?.label)
                  }
                  accessibilityRole="link"
                  accessibilityLabel={announcement.link.label}
                  accessibilityHint="Opens outside Rabbani Activities"
                  style={({ pressed }) => [
                    {
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 9,
                      padding: 14,
                      borderRadius: 18,
                      backgroundColor: pressed ? theme.colors.primaryPressed : theme.colors.primary,
                    },
                    theme.elevation.md,
                  ]}
                >
                  <Text variant="title" style={{ fontSize: 14, color: theme.colors.onPrimary }}>
                    {announcement.link.label}
                  </Text>
                  <ArrowRight size={16} color={theme.colors.onPrimary} strokeWidth={1.9} />
                </Pressable>
              ) : null}

              {announcement.relatedEventId ? (
                <Pressable
                  onPress={() => router.push(`/event/${announcement.relatedEventId}`)}
                  accessibilityRole="button"
                  accessibilityLabel="View the related program"
                  style={({ pressed }) => ({
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 9,
                    padding: 14,
                    borderRadius: 18,
                    borderWidth: 1,
                    borderColor: theme.colors.borderStrong,
                    backgroundColor: pressed ? theme.colors.surfaceAlt : 'transparent',
                  })}
                >
                  <Text variant="title" style={{ fontSize: 14, color: theme.colors.primary }}>
                    View the related program
                  </Text>
                  <ArrowRight size={16} color={theme.colors.primary} strokeWidth={1.9} />
                </Pressable>
              ) : null}
            </View>
          </ScrollView>
        )}
      </QueryBoundary>
    </Screen>
  );
}
