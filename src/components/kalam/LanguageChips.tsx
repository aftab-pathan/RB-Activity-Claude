import { ScrollView, View } from 'react-native';

import { Chip } from '@/components/ui/Chip';
import { Text } from '@/components/ui/Text';
import { type LanguageCode, languageMeta } from '@/data/models';
import { scriptFaces } from '@/theme/typography';

export type LanguageChipsProps = {
  languages: readonly LanguageCode[];
  value: LanguageCode;
  onChange: (language: LanguageCode) => void;
  label?: string;
  /** Renders each chip in the language's own script rather than in English. */
  native?: boolean;
};

/** The language switcher above a Kalam's lyrics. */
export function LanguageChips({
  languages,
  value,
  onChange,
  label = 'Languages',
  native = false,
}: LanguageChipsProps): React.JSX.Element {
  return (
    <View>
      {label ? (
        <Text variant="overline" color="textMuted" style={{ marginBottom: 9 }}>
          {label}
        </Text>
      ) : null}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 7, paddingRight: 8 }}
        accessibilityRole="tablist"
      >
        {languages.map((code) => {
          const meta = languageMeta(code);
          return (
            <Chip
              key={code}
              label={native ? meta.nativeName : meta.label}
              selected={code === value}
              onPress={() => onChange(code)}
              tone="neutral"
              accessibilityHint={`Show the lyrics in ${meta.label}`}
              {...(native ? { fontFamily: scriptFaces[meta.script].bold } : {})}
            />
          );
        })}
      </ScrollView>
    </View>
  );
}
