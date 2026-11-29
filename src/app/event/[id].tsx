import {
  CalendarDays,
  Download,
  ExternalLink,
  Expand,
  Info,
  MapPin,
  Play,
  Star,
} from 'lucide-react-native';
import { Image, type ImageLoadEventData } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { QueryBoundary } from '@/components/feedback/QueryBoundary';
import { DetailRow } from '@/components/events/DetailRow';
import { EventCoverViewer } from '@/components/events/EventCoverViewer';
import { NotifyMeCard } from '@/components/events/NotifyMeCard';
import { AppHeader } from '@/components/layout/AppHeader';
import { GradientPanel } from '@/components/layout/GradientPanel';
import { Screen } from '@/components/layout/Screen';
import { RichHtmlText } from '@/components/ui/RichHtmlText';
import { Surface } from '@/components/ui/Surface';
import { Text } from '@/components/ui/Text';
import {
  type ExternalLink as EventLink,
  type RabbaniEvent,
  eventCategoryLabel,
  toImageSource,
} from '@/data/models';
import { useEvent } from '@/features/events/hooks';
import { useEventReminder } from '@/features/events/useEventReminder';
import { useExternalLink } from '@/hooks/useExternalLink';
import { formatDateTime, formatFullDate } from '@/lib/datetime';
import { useTheme } from '@/theme';
import { fonts } from '@/theme/typography';

const DEFAULT_COVER_ASPECT_RATIO = 16 / 9;

export default function EventDetailScreen(): React.JSX.Element {
  const theme = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const query = useEvent(id);
  const reminder = useEventReminder(query.data);
  const [coverViewerOpen, setCoverViewerOpen] = useState(false);
  // Sized to the photo's own proportions once known, so the image is never
  // cropped and never sits in a box with awkward empty space either side.
  const [coverAspectRatio, setCoverAspectRatio] = useState(DEFAULT_COVER_ASPECT_RATIO);

  const heading = query.data;

  return (
    <Screen edges={['left', 'right']}>
      <AppHeader
        title={heading?.title ?? 'Program'}
        subtitle={
          heading
            ? `${eventCategoryLabel(heading.category)} · ${formatFullDate(heading.startsAt)}`
            : undefined
        }
      />

      <QueryBoundary query={query} loading={{ shape: 'article' }}>
        {(event) => {
          // Mirrors EventCard's treatment: a highlighted event with no cover
          // image gets a gold hero instead of maroon, styling only.
          const highlighted = Boolean(event.highlighted);
          const gold = highlighted && !event.cover;
          const heroInk = gold ? '#4A1420' : '#FCFAF5';

          return (
            <>
              <ScrollView
                contentContainerStyle={{ paddingBottom: 36 }}
                showsVerticalScrollIndicator={false}
              >
                {event.cover ? (
                  <Pressable
                    onPress={() => setCoverViewerOpen(true)}
                    accessibilityRole="button"
                    accessibilityLabel={`View cover image for ${event.title} full screen`}
                    style={{ margin: 18, marginBottom: 0 }}
                  >
                    <View
                      style={[
                        {
                          width: '100%',
                          aspectRatio: coverAspectRatio,
                          borderRadius: theme.radii.card,
                          overflow: 'hidden',
                          backgroundColor: theme.colors.surfaceAlt,
                        },
                        highlighted
                          ? { borderWidth: 2, borderColor: theme.colors.accent }
                          : { borderWidth: 1, borderColor: theme.colors.border },
                      ]}
                    >
                      <Image
                        source={toImageSource(event.cover)}
                        contentFit="contain"
                        transition={160}
                        style={StyleSheet.absoluteFill}
                        onLoad={(e: ImageLoadEventData) => {
                          const { width, height } = e.source;
                          if (width > 0 && height > 0) setCoverAspectRatio(width / height);
                        }}
                        accessibilityIgnoresInvertColors
                        accessibilityLabel={`Cover image for ${event.title}. Activate to view full screen.`}
                      />
                      <View
                        pointerEvents="none"
                        style={{
                          position: 'absolute',
                          right: 10,
                          bottom: 10,
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 6,
                          height: 27,
                          paddingHorizontal: 10,
                          borderRadius: theme.radii.pill,
                          backgroundColor: 'rgba(20,10,12,0.6)',
                        }}
                      >
                        <Expand size={12} color="#FCFAF5" strokeWidth={2} />
                        <Text variant="overline" style={{ fontSize: 9, color: '#FCFAF5' }}>
                          View full screen
                        </Text>
                      </View>
                    </View>
                  </Pressable>
                ) : null}

                <GradientPanel
                  tile={260}
                  style={{ height: 172, justifyContent: 'flex-end' }}
                  {...(gold ? { colors: ['#E3CF9A', '#8A6A24'], patternOpacity: 0.14 } : {})}
                >
                  <View style={{ padding: 20 }}>
                    <View
                      style={{
                        alignSelf: 'flex-start',
                        height: 23,
                        paddingHorizontal: 10,
                        borderRadius: theme.radii.pill,
                        backgroundColor: gold ? 'rgba(74,20,32,0.14)' : 'rgba(198,161,91,0.24)',
                        borderWidth: 1,
                        borderColor: gold ? 'rgba(74,20,32,0.35)' : 'rgba(227,207,154,0.5)',
                        justifyContent: 'center',
                        marginBottom: 10,
                      }}
                    >
                      <Text
                        variant="overline"
                        style={{ fontSize: 9.5, color: gold ? '#4A1420' : '#E3CF9A' }}
                      >
                        {eventCategoryLabel(event.category)}
                      </Text>
                    </View>
                    <Text
                      style={{
                        fontFamily: fonts.display,
                        fontSize: 27,
                        lineHeight: 31,
                        color: heroInk,
                        letterSpacing: 0.25,
                      }}
                    >
                      {event.title}
                    </Text>
                  </View>
                </GradientPanel>

                <View style={{ padding: 18, paddingTop: 20, gap: 18 }}>
                  <Surface
                    radius="lg"
                    tone="background"
                    style={{ paddingHorizontal: 16, paddingVertical: 6 }}
                  >
                    {event.speakerDetails ? (
                      <DetailRow
                        icon={<Star size={18} color={theme.colors.primary} strokeWidth={1.6} />}
                        label="Muqarrir"
                        value={event.speakerDetails}
                      />
                    ) : null}
                    <DetailRow
                      icon={
                        <CalendarDays size={18} color={theme.colors.primary} strokeWidth={1.6} />
                      }
                      label="Date & Time"
                      value={formatDateTime(event.startsAt)}
                    />
                    <DetailRow
                      icon={<MapPin size={18} color={theme.colors.primary} strokeWidth={1.6} />}
                      label="Place"
                      value={`${event.venue.name}, ${event.venue.city}`}
                      last
                    />
                  </Surface>

                  {event.description ? (
                    <View>
                      <Text variant="label" color="primary" style={{ marginBottom: 9 }}>
                        About this program
                      </Text>
                      <RichHtmlText variant="callout" color="textSoft">
                        {event.description}
                      </RichHtmlText>
                    </View>
                  ) : null}

                  <NotifyMeCard controller={reminder} />

                  <EventLinks event={event} />
                </View>
              </ScrollView>

              {coverViewerOpen && event.cover ? (
                <EventCoverViewer
                  source={event.cover}
                  title={event.title}
                  onClose={() => setCoverViewerOpen(false)}
                />
              ) : null}
            </>
          );
        }}
      </QueryBoundary>
    </Screen>
  );
}

/**
 * External actions for a program.
 *
 * A maps action is synthesised when the backend supplies none, because every event
 * has a venue and "how do I get there" is the most common question about one.
 */
function EventLinks({ event }: { event: RabbaniEvent }): React.JSX.Element | null {
  const theme = useTheme();
  const openLink = useExternalLink();

  const hasMaps = event.links.some((link) => link.kind === 'maps');
  const links: EventLink[] = hasMaps
    ? [...event.links]
    : [
        ...event.links,
        {
          kind: 'maps',
          label: 'Open in Google Maps',
          url:
            event.venue.mapsUrl ??
            `https://maps.google.com/?q=${encodeURIComponent(
              `${event.venue.name}, ${event.venue.city}`,
            )}`,
        },
      ];

  if (links.length === 0) return null;

  return (
    <View style={{ gap: 10 }}>
      {links.map((link, index) => (
        <Pressable
          key={`${link.kind}-${link.url}`}
          onPress={() => void openLink(link.url, link.label)}
          accessibilityRole="link"
          accessibilityLabel={link.label}
          accessibilityHint="Opens outside Rabbani Activities"
          style={({ pressed }) => [
            {
              flexDirection: 'row',
              alignItems: 'center',
              gap: 12,
              padding: 16,
              paddingVertical: 14,
              borderRadius: 18,
              backgroundColor: index === 0 ? theme.colors.primary : theme.colors.surface,
              ...(index === 0 ? {} : { borderWidth: 1, borderColor: theme.colors.borderStrong }),
              opacity: pressed ? 0.9 : 1,
            },
            index === 0 ? theme.elevation.md : null,
          ]}
        >
          <LinkIcon kind={link.kind} inverted={index === 0} />
          <Text
            variant="title"
            style={{
              flex: 1,
              fontSize: 14,
              color: index === 0 ? theme.colors.onPrimary : theme.colors.primary,
            }}
          >
            {link.label}
          </Text>
          <ExternalLink
            size={16}
            color={index === 0 ? theme.colors.onPrimary : theme.colors.primary}
            strokeWidth={1.8}
            opacity={0.7}
          />
        </Pressable>
      ))}

      <View style={{ flexDirection: 'row', gap: 7, marginTop: 4 }}>
        <Info size={14} color={theme.colors.accentInk} strokeWidth={1.8} style={{ marginTop: 2 }} />
        <Text variant="caption" color="textMuted" style={{ flex: 1 }}>
          These links open outside Rabbani Activities.
        </Text>
      </View>
    </View>
  );
}

function LinkIcon({
  kind,
  inverted,
}: {
  kind: EventLink['kind'];
  inverted: boolean;
}): React.JSX.Element {
  const theme = useTheme();
  const color = inverted ? theme.colors.onPrimary : theme.colors.primary;

  if (kind === 'youtube') return <Play size={19} color={color} strokeWidth={1.7} />;
  if (kind === 'maps') return <MapPin size={19} color={color} strokeWidth={1.7} />;
  if (kind === 'download') return <Download size={19} color={color} strokeWidth={1.7} />;
  return <ExternalLink size={19} color={color} strokeWidth={1.7} />;
}
