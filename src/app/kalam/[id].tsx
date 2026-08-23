import { Maximize2 } from 'lucide-react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';

import { ErrorState } from '@/components/feedback/ErrorState';
import { QueryBoundary } from '@/components/feedback/QueryBoundary';
import { FontSizeControl } from '@/components/kalam/FontSizeControl';
import { LanguageChips } from '@/components/kalam/LanguageChips';
import { LyricsView } from '@/components/kalam/LyricsView';
import { AppHeader } from '@/components/layout/AppHeader';
import { Screen } from '@/components/layout/Screen';
import { EmptyState } from '@/components/feedback/EmptyState';
import { PdfDocumentView } from '@/components/pdf/PdfDocumentView';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Text } from '@/components/ui/Text';
import {
  type Kalam,
  type LanguageCode,
  findRendition,
  hasPdfMode,
  hasTextMode,
  kalamLanguages,
  resolveRendition,
  sortLanguages,
} from '@/data/models';
import { useKalam, useKalamPdfUri } from '@/features/kalam/hooks';
import { useSettingsStore } from '@/store/settingsStore';
import { useTheme } from '@/theme';

type ReadingMode = 'text' | 'pdf';

export default function KalamDetailScreen(): React.JSX.Element {
  const theme = useTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const query = useKalam(id);
  const kalam = query.data;

  const preferred = useSettingsStore((state) => state.preferredKalamLanguage);
  const fontSize = useSettingsStore((state) => state.readerFontSize);
  const increase = useSettingsStore((state) => state.increaseReaderFontSize);
  const decrease = useSettingsStore((state) => state.decreaseReaderFontSize);
  const reset = useSettingsStore((state) => state.resetReaderFontSize);

  // Only languages with something to actually show — a rendition entry that has
  // neither lyrics nor a PDF yet stays hidden rather than offering a dead end.
  const languages = useMemo(() => {
    if (!kalam) return [];
    const available = kalamLanguages(kalam).filter((code) => {
      const rendition = findRendition(kalam, code);
      return hasTextMode(rendition) || hasPdfMode(rendition);
    });
    return sortLanguages(available);
  }, [kalam]);

  // Opens in the reader's preferred language when this Kalam has it, else the first
  // rendition available. `null` means "follow the preference" until they choose.
  const [chosen, setChosen] = useState<LanguageCode | null>(null);
  const language =
    chosen ?? (kalam ? (resolveRendition(kalam, preferred)?.language ?? languages[0]) : undefined);

  const rendition = kalam && language ? findRendition(kalam, language) : undefined;
  const canText = hasTextMode(rendition);
  const canPdf = hasPdfMode(rendition);

  const [requestedMode, setRequestedMode] = useState<ReadingMode>('text');
  // A PDF-only rendition (the common case — most Kalam ship a PDF, not a
  // transcription) has nothing to toggle: it renders directly, no Text/PDF switch.
  const mode: ReadingMode = canPdf && (!canText || requestedMode === 'pdf') ? 'pdf' : 'text';

  const onPickLanguage = (next: LanguageCode): void => {
    // Scoped to this Kalam only — it must never silently overwrite the reader's
    // "Preferred Kalam language" set in Settings, or that setting would stop being
    // reliable the moment someone peeked at a different language once.
    setChosen(next);
  };

  return (
    <Screen edges={['left', 'right']}>
      <AppHeader
        title={kalam?.title ?? 'Kalam'}
        subtitle={kalam ? `By ${kalam.author}` : undefined}
        action={
          kalam && language && ((mode === 'text' && canText) || (mode === 'pdf' && canPdf)) ? (
            <Pressable
              onPress={() =>
                mode === 'text'
                  ? router.push(`/reader/${kalam.id}?language=${language}`)
                  : router.push(`/document/${kalam.id}?type=kalam&language=${language}`)
              }
              accessibilityRole="button"
              accessibilityLabel="Read full screen"
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                height: 34,
                paddingHorizontal: 13,
                borderRadius: theme.radii.pill,
                backgroundColor: pressed ? theme.colors.primaryPressed : theme.colors.primary,
              })}
            >
              <Maximize2 size={14} color={theme.colors.onPrimary} strokeWidth={2} />
              <Text
                variant="label"
                weight="semibold"
                style={{ color: theme.colors.onPrimary, fontSize: 11.5 }}
              >
                Full screen
              </Text>
            </Pressable>
          ) : undefined
        }
      />

      <QueryBoundary query={query} loading={{ shape: 'article', count: 6 }}>
        {() =>
          !kalam || !language ? null : (
            <ScrollView
              contentContainerStyle={{ paddingBottom: 40 }}
              showsVerticalScrollIndicator={false}
            >
              <View style={{ padding: 18, paddingBottom: 16, gap: 16 }}>
                {canPdf && canText ? (
                  <SegmentedControl
                    layout="fill"
                    segments={[
                      { value: 'text', label: 'Text' },
                      { value: 'pdf', label: 'PDF' },
                    ]}
                    value={mode}
                    onChange={setRequestedMode}
                    accessibilityLabel="Reading mode"
                  />
                ) : null}

                <LanguageChips languages={languages} value={language} onChange={onPickLanguage} />
              </View>

              {mode === 'text' ? (
                rendition?.lyrics ? (
                  <View>
                    <FontSizeControl
                      size={fontSize}
                      onIncrease={increase}
                      onDecrease={decrease}
                      onReset={reset}
                    />
                    <View style={{ padding: 22, paddingBottom: 34 }}>
                      <LyricsView
                        lyrics={rendition.lyrics}
                        language={language}
                        fontSize={fontSize}
                        title={kalam.title}
                        author={kalam.author}
                      />
                    </View>
                  </View>
                ) : (
                  <EmptyState
                    variant="plain"
                    title="Not available in this language yet"
                    message="Choose another language, or check back later, InshaAllah."
                  />
                )
              ) : rendition?.pdf ? (
                <View style={{ paddingHorizontal: 18, paddingBottom: 30 }}>
                  <InlineKalamPdf kalam={kalam} language={language} />
                </View>
              ) : null}
            </ScrollView>
          )
        }
      </QueryBoundary>
    </Screen>
  );
}

/**
 * The PDF rendered directly on the page, in a bounded box — not a button that
 * navigates away. `react-native-pdf-renderer` handles its own paging/zoom inside
 * that fixed height, so it does not fight the surrounding ScrollView. "Full
 * screen" in the header is still there for anyone who wants the bigger,
 * immersive view.
 */
function InlineKalamPdf({
  kalam,
  language,
}: {
  kalam: Kalam;
  language: LanguageCode;
}): React.JSX.Element {
  const theme = useTheme();
  const uri = useKalamPdfUri(kalam, language);

  return (
    <View
      style={[
        {
          height: 520,
          borderRadius: theme.radii.card,
          overflow: 'hidden',
          borderWidth: 1,
          borderColor: theme.colors.border,
          backgroundColor: theme.colors.surface,
        },
        theme.elevation.sm,
      ]}
    >
      {uri.isError ? (
        <ErrorState
          error={uri.error}
          title="Unable to load this PDF"
          onRetry={() => void uri.refetch()}
        />
      ) : uri.data ? (
        <PdfDocumentView uri={uri.data} style={{ flex: 1 }} />
      ) : (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 }}>
          <ActivityIndicator color={theme.colors.primary} />
          <Text variant="caption" color="textMuted">
            Opening PDF…
          </Text>
        </View>
      )}
    </View>
  );
}
