import { Pressable, View, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme';

import { Text } from './Text';

export type ChipTone = 'primary' | 'accent' | 'neutral';

export type ChipProps = {
  label: string;
  /** Selected chips invert to the primary fill. */
  selected?: boolean;
  onPress?: () => void;
  tone?: ChipTone;
  style?: ViewStyle;
  /** Overrides the label font, used for language chips shown in their own script. */
  fontFamily?: string;
  accessibilityHint?: string;
};

/**
 * The pill used for event categories, Kalam languages and Library filters.
 * Static when `onPress` is omitted (a badge), interactive otherwise (a filter).
 */
export function Chip({
  label,
  selected = false,
  onPress,
  tone = 'primary',
  style,
  fontFamily,
  accessibilityHint,
}: ChipProps): React.JSX.Element {
  const theme = useTheme();

  const resting =
    tone === 'accent'
      ? { bg: theme.colors.accentSoft, ink: theme.colors.accentInk, border: 'transparent' }
      : tone === 'neutral'
        ? { bg: 'transparent', ink: theme.colors.textMuted, border: theme.colors.borderStrong }
        : { bg: theme.colors.primarySoft, ink: theme.colors.primary, border: 'transparent' };

  const active = {
    bg: theme.colors.primary,
    ink: theme.colors.onPrimary,
    border: theme.colors.primary,
  };
  const colors = selected ? active : resting;

  const body = (
    <View
      style={[
        {
          height: 32,
          paddingHorizontal: 14,
          borderRadius: theme.radii.pill,
          backgroundColor: colors.bg,
          borderWidth: 1,
          borderColor: colors.border,
          alignItems: 'center',
          justifyContent: 'center',
        },
        style,
      ]}
    >
      <Text
        variant="label"
        color="inherit"
        weight="semibold"
        style={{ color: colors.ink, ...(fontFamily ? { fontFamily } : {}) }}
      >
        {label}
      </Text>
    </View>
  );

  if (!onPress) return body;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      {...(accessibilityHint ? { accessibilityHint } : {})}
      hitSlop={theme.hitSlop}
    >
      {body}
    </Pressable>
  );
}
