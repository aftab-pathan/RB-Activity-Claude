import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme';

import { JaliPattern } from './JaliPattern';

export type GradientPanelProps = {
  children?: React.ReactNode;
  style?: ViewStyle;
  /** Jali tile size; pass 0 to omit the texture. */
  tile?: number;
  radius?: number;
  /**
   * Overrides the default maroon `headerFrom`/`headerTo` pair — e.g. the gold
   * treatment for a highlighted event. Needs at least two colours.
   */
  colors?: readonly [string, string, ...string[]];
  /** Jali texture opacity/tint over a non-default `colors` gradient. */
  patternOpacity?: number;
};

/**
 * The maroon gradient block used for the home header, event hero, Shijra banner,
 * onboarding hero and book spines — always with the Jali texture over it.
 */
export function GradientPanel({
  children,
  style,
  tile = 240,
  radius,
  colors,
  patternOpacity,
}: GradientPanelProps): React.JSX.Element {
  const theme = useTheme();

  return (
    <View
      style={[{ overflow: 'hidden', ...(radius != null ? { borderRadius: radius } : {}) }, style]}
    >
      <LinearGradient
        colors={colors ?? [theme.colors.headerFrom, theme.colors.headerTo]}
        // 150deg in CSS terms: top-left to bottom-right.
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      {tile > 0 ? (
        <JaliPattern tile={tile} opacity={patternOpacity ?? (theme.isDark ? 0.09 : 0.16)} />
      ) : null}
      {children}
    </View>
  );
}
