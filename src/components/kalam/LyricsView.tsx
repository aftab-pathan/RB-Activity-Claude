import { Text as RNText, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { type LanguageCode, languageMeta } from '@/data/models';
import { useTheme } from '@/theme';
import { fonts, scriptFaces } from '@/theme/typography';

export type LyricsViewProps = {
  lyrics: string;
  language: LanguageCode;
  fontSize: number;
  title?: string;
  author?: string;
};

/**
 * Long-form lyric rendering.
 *
 * Script drives the face, the line height, the alignment and the writing direction:
 * Nastaliq needs 2.6× leading and reads right-to-left, while Gujarati, Devanagari
 * and Roman Urdu sit centred at 2.05×. `writingDirection` is set per-block rather
 * than flipping the whole app into RTL, so a right-to-left Kalam never rearranges
 * the surrounding chrome.
 */
export function LyricsView({
  lyrics,
  language,
  fontSize,
  title,
  author,
}: LyricsViewProps): React.JSX.Element {
  const theme = useTheme();
  const meta = languageMeta(language);
  const face = scriptFaces[meta.script];

  return (
    <View>
      {title ? (
        <View style={{ alignItems: 'center', marginBottom: 20 }}>
          <RNText
            style={{
              fontFamily: fonts.display,
              fontSize: 22,
              lineHeight: 29,
              color: theme.colors.text,
              textAlign: 'center',
            }}
          >
            {title}
          </RNText>
          {author ? (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 9,
                marginTop: 10,
              }}
            >
              <View style={{ width: 22, height: 1, backgroundColor: theme.colors.accent }} />
              <Text variant="overline" color="textMuted">
                {author}
              </Text>
              <View style={{ width: 22, height: 1, backgroundColor: theme.colors.accent }} />
            </View>
          ) : null}
        </View>
      ) : null}

      <RNText
        accessibilityLanguage={language}
        selectable
        // The reader controls its own size; OS text scaling on top would double-apply.
        allowFontScaling={false}
        style={{
          fontFamily: face.regular,
          fontSize,
          lineHeight: fontSize * face.lineHeightRatio,
          color: theme.colors.text,
          textAlign: face.align,
          writingDirection: face.direction,
        }}
      >
        {lyrics}
      </RNText>
    </View>
  );
}
