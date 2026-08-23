import { X } from 'lucide-react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';

import { ErrorState } from '@/components/feedback/ErrorState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { FontSizeControl } from '@/components/kalam/FontSizeControl';
import { LyricsView } from '@/components/kalam/LyricsView';
import { Screen } from '@/components/layout/Screen';
import { IconButton } from '@/components/ui/IconButton';
import { Text } from '@/components/ui/Text';
import { type LanguageCode, isLanguageCode, languageMeta, resolveRendition } from '@/data/models';
import { useKalam } from '@/features/kalam/hooks';
import { useSettingsStore } from '@/store/settingsStore';
import { useTheme } from '@/theme';
import { fonts } from '@/theme/typography';

/**
 * Full-screen reading.
 *
 * A distraction-free view for reading a Kalam aloud in a mehfil: no tab bar, no
 * navigation chrome, and the screen is kept awake while it is open — which is the
 * whole point of the mode.
 */
export default function ReaderScreen(): React.JSX.Element {
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ id: string; language?: string }>();

  const query = useKalam(params.id);
  const kalam = query.data;

  const preferred = useSettingsStore((state) => state.preferredKalamLanguage);
  const fontSize = useSettingsStore((state) => state.readerFontSize);
  const increase = useSettingsStore((state) => state.increaseReaderFontSize);
  const decrease = useSettingsStore((state) => state.decreaseReaderFontSize);
  const reset = useSettingsStore((state) => state.resetReaderFontSize);

  useEffect(() => {
    void activateKeepAwakeAsync('kalam-reader');
    return () => {
      void deactivateKeepAwake('kalam-reader');
    };
  }, []);

  const requested: LanguageCode | undefined =
    params.language && isLanguageCode(params.language) ? params.language : undefined;
  const rendition = kalam ? resolveRendition(kalam, requested ?? preferred) : undefined;

  return (
    <Screen edges={['left', 'right']} tone="background">
      <View
        style={{
          paddingTop: insets.top + 12,
          paddingHorizontal: 22,
          paddingBottom: 12,
          flexDirection: 'row',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <View style={{ flex: 1 }}>
          <Text
            numberOfLines={2}
            style={{
              fontFamily: fonts.display,
              fontSize: 19,
              lineHeight: 24,
              color: theme.colors.text,
            }}
          >
            {kalam?.title ?? 'Kalam'}
          </Text>
          {rendition ? (
            <Text variant="overline" color="textMuted" style={{ marginTop: 7 }}>
              {languageMeta(rendition.language).label}
            </Text>
          ) : null}
        </View>

        <IconButton
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/kalam'))}
          accessibilityLabel="Close full screen"
          size={36}
        >
          <X size={16} color={theme.colors.primary} strokeWidth={2.2} />
        </IconButton>
      </View>

      {query.isPending ? (
        <LoadingState shape="article" count={8} />
      ) : !kalam || !rendition?.lyrics ? (
        <ErrorState
          error={query.error ?? new Error('These lyrics are not available.')}
          onRetry={() => void query.refetch()}
        />
      ) : (
        <>
          <FontSizeControl
            size={fontSize}
            onIncrease={increase}
            onDecrease={decrease}
            onReset={reset}
          />
          <ScrollView
            contentContainerStyle={{
              paddingHorizontal: 26,
              paddingTop: 18,
              paddingBottom: insets.bottom + 48,
            }}
            showsVerticalScrollIndicator={false}
          >
            <LyricsView
              lyrics={rendition.lyrics}
              language={rendition.language}
              fontSize={fontSize}
            />
          </ScrollView>
        </>
      )}
    </Screen>
  );
}
