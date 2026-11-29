import { useRouter } from 'expo-router';
import { FlatList, Pressable, View } from 'react-native';

import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { OfflineBanner } from '@/components/feedback/OfflineBanner';
import { AppHeader } from '@/components/layout/AppHeader';
import { GradientPanel } from '@/components/layout/GradientPanel';
import { Screen } from '@/components/layout/Screen';
import { Text } from '@/components/ui/Text';
import { languageMeta } from '@/data/models';
import { useShijraDocuments } from '@/features/shijra/hooks';
import { useTheme } from '@/theme';
import { fonts, scriptFaces } from '@/theme/typography';

export default function ShijraScreen(): React.JSX.Element {
  const theme = useTheme();
  const router = useRouter();
  const query = useShijraDocuments();

  return (
    <Screen>
      <AppHeader
        title="Shijra Sharif"
        subtitle={query.data ? `${query.data.length} languages` : undefined}
        showBack={false}
      />
      <OfflineBanner />

      <FlatList
        data={query.data ?? []}
        keyExtractor={(document) => document.id}
        contentContainerStyle={{ padding: 18, paddingBottom: 32, gap: 12 }}
        showsVerticalScrollIndicator={false}
        // Virtualization tuning — see (tabs)/index.tsx.
        initialNumToRender={8}
        maxToRenderPerBatch={8}
        windowSize={7}
        removeClippedSubviews
        ListHeaderComponent={
          <GradientPanel tile={240} radius={theme.radii.card} style={{ marginBottom: 8 }}>
            <View style={{ padding: 22 }}>
              <Text
                style={{
                  fontFamily: fonts.display,
                  fontSize: 22,
                  lineHeight: 27,
                  color: '#FCFAF5',
                }}
              >
                Shijra Sharif
              </Text>
              <Text
                variant="caption"
                style={{
                  color: 'rgba(243,238,228,0.75)',
                  marginTop: 8,
                  maxWidth: 260,
                  lineHeight: 20,
                }}
              >
                The chain of the Rabbani Silsila. Every document is bundled with the app, so it
                opens even without a connection.
              </Text>
            </View>
          </GradientPanel>
        }
        renderItem={({ item }) => {
          const meta = languageMeta(item.language);
          const face = scriptFaces[meta.script];

          return (
            <Pressable
              onPress={() => router.push(`/document/${item.id}`)}
              accessibilityRole="button"
              accessibilityLabel={`${meta.label} Shijra Sharif, ${item.pageCount} pages`}
              accessibilityHint="Opens the document"
              style={({ pressed }) => [
                {
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 14,
                  padding: 16,
                  paddingVertical: 15,
                  borderRadius: theme.radii.lg,
                  borderWidth: 1,
                  borderColor: theme.colors.border,
                  backgroundColor: theme.colors.surface,
                  opacity: pressed ? 0.92 : 1,
                },
                theme.elevation.sm,
              ]}
            >
              <View
                style={{
                  width: 46,
                  height: 46,
                  borderRadius: theme.radii.md,
                  backgroundColor: theme.colors.accentSoft,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text
                  allowFontScaling={false}
                  style={{
                    fontFamily: face.bold,
                    fontSize: 17,
                    lineHeight: meta.script === 'arabic' ? 34 : 22,
                    color: theme.colors.primary,
                  }}
                >
                  {meta.glyph}
                </Text>
              </View>

              <View style={{ flex: 1, minWidth: 0 }}>
                <Text
                  numberOfLines={1}
                  style={{
                    fontFamily: face.bold,
                    fontSize: 16,
                    lineHeight: meta.script === 'arabic' ? 32 : 22,
                    color: theme.colors.text,
                    marginBottom: 4,
                  }}
                >
                  {meta.nativeName}
                </Text>
                <Text variant="caption" color="textMuted" numberOfLines={1}>
                  {item.description}
                </Text>
              </View>

              <View
                style={{
                  height: 32,
                  paddingHorizontal: 13,
                  borderRadius: theme.radii.pill,
                  backgroundColor: theme.colors.primary,
                  justifyContent: 'center',
                }}
              >
                <Text
                  variant="label"
                  weight="semibold"
                  style={{ color: theme.colors.onPrimary, fontSize: 11.5 }}
                >
                  Open
                </Text>
              </View>
            </Pressable>
          );
        }}
        ListEmptyComponent={
          query.isPending ? (
            <LoadingState shape="tiles" count={4} />
          ) : query.isError ? (
            <ErrorState error={query.error} onRetry={() => void query.refetch()} />
          ) : (
            <EmptyState
              variant="plain"
              title="No documents yet"
              message="The Shijra Sharif will appear here once published, InshaAllah."
            />
          )
        }
      />
    </Screen>
  );
}
