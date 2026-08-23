import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
  type PressableProps,
  type ViewStyle,
} from 'react-native';

import { MIN_TOUCH_TARGET } from '@/theme/tokens';
import { useTheme } from '@/theme';

import { Text } from './Text';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

export type ButtonProps = Omit<PressableProps, 'style' | 'children'> & {
  label: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
  iconLeft?: React.ReactNode;
  iconRight?: React.ReactNode;
  style?: ViewStyle;
};

const SIZES: Record<ButtonSize, { height: number; paddingHorizontal: number; fontSize: number }> = {
  sm: { height: 34, paddingHorizontal: 14, fontSize: 12 },
  md: { height: MIN_TOUCH_TARGET, paddingHorizontal: 22, fontSize: 14 },
  lg: { height: 50, paddingHorizontal: 26, fontSize: 15 },
};

export function Button({
  label,
  variant = 'primary',
  size = 'md',
  loading = false,
  fullWidth = false,
  iconLeft,
  iconRight,
  disabled,
  style,
  ...rest
}: ButtonProps): React.JSX.Element {
  const theme = useTheme();
  const metrics = SIZES[size];
  const isDisabled = Boolean(disabled) || loading;

  const palette: Record<ButtonVariant, { bg: string; ink: string; border?: string }> = {
    primary: { bg: theme.colors.primary, ink: theme.colors.onPrimary },
    secondary: {
      bg: theme.colors.surface,
      ink: theme.colors.primary,
      border: theme.colors.borderStrong,
    },
    ghost: { bg: 'transparent', ink: theme.colors.primary },
  };
  const tone = palette[variant];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      accessibilityLabel={label}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.base,
        {
          height: metrics.height,
          paddingHorizontal: metrics.paddingHorizontal,
          borderRadius: theme.radii.pill,
          backgroundColor:
            pressed && variant === 'primary'
              ? theme.colors.primaryPressed
              : pressed && variant !== 'primary'
                ? theme.colors.surfaceAlt
                : tone.bg,
          ...(tone.border ? { borderWidth: 1, borderColor: tone.border } : {}),
          opacity: isDisabled ? 0.45 : 1,
          alignSelf: fullWidth ? 'stretch' : 'flex-start',
        },
        style,
      ]}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator size="small" color={tone.ink} />
      ) : (
        <View style={styles.content}>
          {iconLeft}
          <Text
            variant="label"
            color="inherit"
            weight="semibold"
            style={{ color: tone.ink, fontSize: metrics.fontSize }}
          >
            {label}
          </Text>
          {iconRight}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center', flexDirection: 'row' },
  content: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
