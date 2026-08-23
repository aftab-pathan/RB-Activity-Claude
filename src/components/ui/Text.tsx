import { Text as RNText, type TextProps as RNTextProps, type TextStyle } from 'react-native';

import { useTheme } from '@/theme';
import type { TypeToken } from '@/theme/typography';

export type TextColor =
  | 'text'
  | 'textSoft'
  | 'textMuted'
  | 'textFaint'
  | 'primary'
  | 'accentInk'
  | 'onPrimary'
  | 'headerInk'
  | 'headerInkMuted'
  | 'danger'
  | 'inherit';

export type TextProps = RNTextProps & {
  variant?: TypeToken;
  color?: TextColor;
  align?: TextStyle['textAlign'];
  /** Renders the whole label in the accent gold used for section eyebrows. */
  weight?: 'regular' | 'medium' | 'semibold' | 'bold';
};

/**
 * The only text primitive in the app.
 *
 * Every string goes through here so that the type scale, colour roles and dynamic
 * type behaviour stay consistent. `maxFontSizeMultiplier` is capped rather than
 * disabled: users who scale text up still get larger text, but a 300% setting
 * cannot break the tight card layouts.
 */
export function Text({
  variant = 'body',
  color = 'text',
  align,
  weight,
  style,
  maxFontSizeMultiplier = 1.6,
  ...rest
}: TextProps): React.JSX.Element {
  const theme = useTheme();

  const weightFamily =
    weight === 'bold'
      ? 'Figtree_700Bold'
      : weight === 'semibold'
        ? 'Figtree_600SemiBold'
        : weight === 'medium'
          ? 'Figtree_500Medium'
          : weight === 'regular'
            ? 'Figtree_400Regular'
            : undefined;

  return (
    <RNText
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      style={[
        theme.type[variant],
        color === 'inherit' ? null : { color: theme.colors[color] },
        weightFamily ? { fontFamily: weightFamily } : null,
        align ? { textAlign: align } : null,
        style,
      ]}
      {...rest}
    />
  );
}
