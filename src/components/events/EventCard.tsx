import { Image } from 'expo-image';
import { Clock, MapPin, Play, Star } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { GradientPanel } from '@/components/layout/GradientPanel';
import { MarqueeText } from '@/components/ui/MarqueeText';
import { Text } from '@/components/ui/Text';
import {
  type RabbaniEvent,
  eventCategoryLabel,
  showsCoverOnCard,
  toImageSource,
} from '@/data/models';
import { calendarChip, formatTime } from '@/lib/datetime';
import { useTheme } from '@/theme';
import { fonts } from '@/theme/typography';

export type EventCardProps = {
  event: RabbaniEvent;
  onPress: () => void;
};

/**
 * The event card: maroon hero with the category, title and a date chip, then a
 * detail strip with the speaker, venue and time.
 *
 * `event.highlighted` (a bigger occasion, e.g. Urs Mubarak vs. a weekly Halqa)
 * changes the card's styling only, deliberately with no "Featured"/"Major" text
 * badge — a thicker gold ring, a deeper shadow and a bolder title, regardless of
 * whether the event has a cover photo. An event with no visible cover (none set,
 * or hidden via `hideCoverOnCard` — see `showsCoverOnCard`) additionally gets a
 * gold hero (instead of maroon) with maroon text, the reverse of the normal card,
 * so it reads as distinct at a glance in a scrolling list; an event that *does*
 * show a cover photo here keeps it as the hero and relies on the ring/shadow/title
 * instead — the photo itself can't turn gold.
 */
export function EventCard({ event, onPress }: EventCardProps): React.JSX.Element {
  const theme = useTheme();
  const chip = calendarChip(event.startsAt);
  const category = eventCategoryLabel(event.category);
  const youtubeLink = event.links.find((link) => link.kind === 'youtube');
  const highlighted = Boolean(event.highlighted);
  const showCover = showsCoverOnCard(event);
  const gold = highlighted && !showCover;
  const heroHeight = highlighted ? 116 : 104;

  const heroInk = gold ? '#4A1420' : '#FCFAF5';
  const heroInkMuted = gold ? '#6E1F2F' : theme.colors.accent;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${category}: ${event.title}`}
      accessibilityHint={`${event.venue.name}, ${event.venue.city}, at ${formatTime(event.startsAt)}. Opens the program.`}
      style={({ pressed }) => [
        {
          borderRadius: theme.radii.card,
          borderWidth: highlighted ? 2 : 1,
          borderColor: highlighted ? theme.colors.accent : theme.colors.border,
          backgroundColor: theme.colors.surface,
          overflow: 'hidden',
          opacity: pressed ? 0.94 : 1,
        },
        highlighted ? theme.elevation.lg : theme.elevation.md,
      ]}
    >
      <View style={{ height: heroHeight }}>
        {showCover && event.cover ? (
          <Image
            source={toImageSource(event.cover)}
            contentFit="cover"
            transition={160}
            style={StyleSheet.absoluteFill}
            accessibilityIgnoresInvertColors
            accessibilityLabel={`Cover image for ${event.title}`}
          />
        ) : null}
        <GradientPanel
          tile={showCover ? 0 : 220}
          style={{ height: '100%', justifyContent: 'flex-end' }}
          {...(showCover
            ? { colors: ['rgba(20,10,12,0.05)', 'rgba(20,10,12,0.8)'] }
            : gold
              ? { colors: ['#E3CF9A', '#8A6A24'], patternOpacity: 0.14 }
              : {})}
        >
          <View style={{ padding: 16, paddingBottom: 13 }}>
            <Text
              variant="overline"
              style={{ color: heroInkMuted, marginBottom: 6, letterSpacing: 1.6 }}
            >
              {category}
            </Text>
            <MarqueeText
              style={{
                fontFamily: fonts.display,
                fontSize: highlighted ? 23 : 20,
                lineHeight: highlighted ? 27 : 24,
                color: heroInk,
                letterSpacing: 0.4,
                fontWeight: highlighted ? '700' : undefined,
              }}
            >
              {event.title}
            </MarqueeText>
          </View>

          <View
            style={{
              position: 'absolute',
              right: 14,
              top: 14,
              width: 48,
              paddingVertical: 6,
              borderRadius: 14,
              alignItems: 'center',
              backgroundColor: 'rgba(252,250,245,0.94)',
            }}
          >
            <Text variant="title" style={{ fontSize: 17, lineHeight: 18, color: '#4A1420' }}>
              {chip.day}
            </Text>
            <Text
              variant="overline"
              style={{ fontSize: 9, marginTop: 3, color: '#8A6A24', letterSpacing: 1 }}
            >
              {chip.month}
            </Text>
          </View>

          {event.cancelled ? (
            <View
              style={{
                position: 'absolute',
                left: 16,
                top: 14,
                paddingHorizontal: 10,
                paddingVertical: 4,
                borderRadius: theme.radii.pill,
                backgroundColor: 'rgba(155,44,44,0.9)',
              }}
            >
              <Text variant="overline" style={{ color: '#FCFAF5' }}>
                Cancelled
              </Text>
            </View>
          ) : null}
        </GradientPanel>
      </View>

      <View style={{ padding: 16, paddingTop: 14 }}>
        {event.speakerDetails ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 10 }}>
            <Star size={15} color={theme.colors.primary} strokeWidth={1.7} />
            <Text variant="bodyStrong" numberOfLines={1} style={{ flex: 1 }}>
              {event.speakerDetails}
            </Text>
          </View>
        ) : null}

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 }}>
            <MapPin size={14} color={theme.colors.textMuted} strokeWidth={1.7} />
            <Text variant="caption" color="textMuted" numberOfLines={1}>
              {event.venue.name}, {event.venue.city}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Clock size={14} color={theme.colors.textMuted} strokeWidth={1.7} />
            <Text variant="caption" color="textMuted">
              {formatTime(event.startsAt)}
            </Text>
          </View>

          {youtubeLink ? (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 5,
                height: 22,
                paddingHorizontal: 9,
                borderRadius: theme.radii.pill,
                backgroundColor: theme.colors.accentSoft,
              }}
            >
              <Play
                size={10}
                color={theme.colors.accentInk}
                strokeWidth={2}
                fill={theme.colors.accentInk}
              />
              <Text variant="overline" style={{ fontSize: 8.5, color: theme.colors.accentInk }}>
                YouTube
              </Text>
            </View>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}
