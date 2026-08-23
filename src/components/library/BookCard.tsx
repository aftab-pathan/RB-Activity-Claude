import { BookOpen, Download } from 'lucide-react-native';
import { Image } from 'expo-image';
import { Pressable, View } from 'react-native';

import { GradientPanel } from '@/components/layout/GradientPanel';
import { MarqueeText } from '@/components/ui/MarqueeText';
import { Text } from '@/components/ui/Text';
import { type Book, toImageSource } from '@/data/models';
import { useTheme } from '@/theme';
import { fonts } from '@/theme/typography';

export type BookCardProps = {
  book: Book;
  /** Opens the external download link (Drive/publisher) — only offered when `book.downloadUrl` exists. */
  onDownload?: () => void;
  /** Opens the in-app PDF viewer — only offered when `book.pdfSource` exists. */
  onView?: () => void;
};

/**
 * A library book. Where no cover art exists, a spine is generated from the brand
 * gradient and the book's short label, so the list never shows a broken image.
 */
export function BookCard({ book, onDownload, onView }: BookCardProps): React.JSX.Element {
  const theme = useTheme();

  return (
    <View
      style={[
        {
          flexDirection: 'row',
          gap: 14,
          padding: 14,
          borderRadius: theme.radii.lg,
          borderWidth: 1,
          borderColor: theme.colors.border,
          backgroundColor: theme.colors.surface,
        },
        theme.elevation.sm,
      ]}
    >
      {book.cover ? (
        <Image
          source={toImageSource(book.cover)}
          contentFit="cover"
          transition={160}
          style={{ width: 62, height: 84, borderRadius: 10 }}
          accessibilityIgnoresInvertColors
          accessibilityLabel={`Cover of ${book.title}`}
        />
      ) : (
        <GradientPanel
          tile={120}
          radius={10}
          style={{ width: 62, height: 84, justifyContent: 'flex-end' }}
        >
          <View
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              bottom: 0,
              width: 5,
              backgroundColor: 'rgba(198,161,91,0.55)',
            }}
          />
          <Text
            numberOfLines={3}
            style={{
              fontFamily: fonts.display,
              fontSize: 9,
              lineHeight: 12,
              color: '#E3CF9A',
              letterSpacing: 0.5,
              padding: 8,
            }}
          >
            {book.spineLabel}
          </Text>
        </GradientPanel>
      )}

      <View style={{ flex: 1, minWidth: 0 }}>
        <MarqueeText variant="title" style={{ marginBottom: 5 }}>
          {book.title}
        </MarqueeText>
        <MarqueeText variant="caption" color="textMuted" style={{ marginBottom: 4 }}>
          {book.author}
        </MarqueeText>
        <Text variant="caption" style={{ color: theme.colors.accentInk, marginBottom: 10 }}>
          {[book.category, book.language, book.sizeLabel].filter(Boolean).join(' · ')}
        </Text>

        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          {onView ? (
            <Pressable
              onPress={onView}
              accessibilityRole="button"
              accessibilityLabel={`View ${book.title}`}
              accessibilityHint="Opens in the in-app PDF viewer"
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                gap: 7,
                height: 32,
                paddingHorizontal: 13,
                borderRadius: theme.radii.pill,
                backgroundColor: pressed ? theme.colors.primaryPressed : theme.colors.primary,
              })}
            >
              <BookOpen size={14} color={theme.colors.onPrimary} strokeWidth={1.9} />
              <Text
                variant="label"
                weight="semibold"
                style={{ color: theme.colors.onPrimary, fontSize: 11.5 }}
              >
                View
              </Text>
            </Pressable>
          ) : null}

          {onDownload ? (
            <Pressable
              onPress={onDownload}
              accessibilityRole="link"
              accessibilityLabel={`Download ${book.title}`}
              accessibilityHint="Opens outside Rabbani Activities"
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                gap: 7,
                height: 32,
                paddingHorizontal: 13,
                borderRadius: theme.radii.pill,
                borderWidth: 1,
                borderColor: theme.colors.borderStrong,
                backgroundColor: pressed ? theme.colors.surfaceAlt : 'transparent',
              })}
            >
              <Download size={14} color={theme.colors.primary} strokeWidth={1.9} />
              <Text
                variant="label"
                weight="semibold"
                style={{ color: theme.colors.primary, fontSize: 11.5 }}
              >
                Download
              </Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    </View>
  );
}
