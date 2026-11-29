import { Pressable, type ViewStyle } from 'react-native';

import { MIN_TOUCH_TARGET } from '@/theme/tokens';
import { useTheme } from '@/theme';

export type IconButtonProps = {
  children: React.ReactNode;
  onPress?: () => void;
  /** Required: an icon-only control is invisible to a screen reader without it. */
  accessibilityLabel: string;
  size?: number;
  tone?: 'surface' | 'translucent' | 'plain';
  style?: ViewStyle;
  disabled?: boolean;
};

/** A circular icon control with a guaranteed 44pt touch target. */
export function IconButton({
  children,
  onPress,
  accessibilityLabel,
  size = 38,
  tone = 'surface',
  style,
  disabled,
}: IconButtonProps): React.JSX.Element {
  const theme = useTheme();
  const slop = Math.max(0, (MIN_TOUCH_TARGET - size) / 2);

  const tones: Record<NonNullable<IconButtonProps['tone']>, ViewStyle> = {
    surface: {
      backgroundColor: theme.colors.surface,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    translucent: {
      backgroundColor: 'rgba(252,250,245,0.08)',
      borderWidth: 1,
      borderColor: 'rgba(227,207,154,0.32)',
    },
    plain: { backgroundColor: 'transparent' },
  };

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: Boolean(disabled) }}
      hitSlop={{ top: slop, bottom: slop, left: slop, right: slop }}
      style={({ pressed }) => [
        {
          width: size,
          height: size,
          borderRadius: theme.radii.pill,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: disabled ? 0.4 : pressed ? 0.72 : 1,
        },
        tones[tone],
        style,
      ]}
    >
      {children}
    </Pressable>
  );
}
