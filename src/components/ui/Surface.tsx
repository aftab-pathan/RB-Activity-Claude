import { View, type ViewProps, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme';
import type { Elevation, Radius } from '@/theme/tokens';

export type SurfaceProps = ViewProps & {
  radius?: Radius | number;
  level?: Elevation;
  /** `surface` for cards and rows, `surfaceAlt` for recessed fills. */
  tone?: 'surface' | 'surfaceAlt' | 'background' | 'transparent';
  bordered?: boolean;
  padding?: number;
};

/** A themed card/panel: background, border, radius and elevation in one place. */
export function Surface({
  radius = 'card',
  level = 'none',
  tone = 'surface',
  bordered = true,
  padding,
  style,
  ...rest
}: SurfaceProps): React.JSX.Element {
  const theme = useTheme();

  const backgroundColor =
    tone === 'transparent'
      ? 'transparent'
      : theme.colors[tone === 'background' ? 'background' : tone];

  const base: ViewStyle = {
    backgroundColor,
    borderRadius: typeof radius === 'number' ? radius : theme.radii[radius],
    ...(bordered ? { borderWidth: 1, borderColor: theme.colors.border } : {}),
    ...(padding != null ? { padding } : {}),
  };

  return <View style={[base, theme.elevation[level], style]} {...rest} />;
}
