import { StyleSheet, View, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme';
import { fonts } from '@/theme/typography';

import { Text } from '@/components/ui/Text';

import { GradientPanel } from './GradientPanel';
import { JaliPattern } from './JaliPattern';

export type BrandMarkProps = {
  size?: number;
  /** `plate` draws the maroon tile; `outline` draws only the gold frame. */
  variant?: 'plate' | 'outline' | 'bare';
  /** Adds the gold rule and the "ACTIVITIES" wordmark below the Urdu mark. */
  withWordmark?: boolean;
  style?: ViewStyle;
};

/**
 * The ربانی lockup, drawn in code.
 *
 * Below roughly 26pt the Nastaliq word stops being legible, so the mark falls back
 * to the single letter ر — exactly as the brand sheet specifies.
 */
export function BrandMark({
  size = 118,
  variant = 'plate',
  withWordmark = false,
  style,
}: BrandMarkProps): React.JSX.Element {
  const theme = useTheme();
  const legible = size >= 26;
  const glyphSize = legible ? size * (withWordmark ? 0.24 : 0.3) : size * 0.5;

  const content = (
    <View style={{ alignItems: 'center', justifyContent: 'center', flex: 1 }}>
      <Text
        accessible={false}
        allowFontScaling={false}
        style={{
          fontFamily: legible ? fonts.urduBold : fonts.display,
          fontSize: glyphSize,
          lineHeight: glyphSize * (legible ? 1.9 : 1.1),
          color: '#E3CF9A',
          writingDirection: 'rtl',
          textAlign: 'center',
        }}
      >
        {legible ? 'ربانی' : 'ر'}
      </Text>
      {withWordmark && legible ? (
        <>
          <View
            style={{
              width: size * 0.24,
              height: 1,
              backgroundColor: 'rgba(198,161,91,0.75)',
              marginTop: size * 0.03,
              marginBottom: size * 0.05,
            }}
          />
          <Text
            allowFontScaling={false}
            style={{
              fontFamily: fonts.medium,
              fontSize: Math.max(7, size * 0.055),
              letterSpacing: size * 0.018,
              color: 'rgba(227,207,154,0.85)',
              textTransform: 'uppercase',
            }}
          >
            Activities
          </Text>
        </>
      ) : null}
    </View>
  );

  const radius = size * 0.29;

  if (variant === 'bare') {
    return (
      <View
        accessibilityRole="image"
        accessibilityLabel="Rabbani Activities"
        style={[{ width: size, height: size }, style]}
      >
        {content}
      </View>
    );
  }

  if (variant === 'outline') {
    return (
      <View
        accessibilityRole="image"
        accessibilityLabel="Rabbani Activities"
        style={[
          {
            width: size,
            height: size,
            borderRadius: radius,
            borderWidth: 1,
            borderColor: 'rgba(227,207,154,0.42)',
            backgroundColor: 'rgba(252,250,245,0.05)',
            // No `overflow: 'hidden'` here — combining it with a border and a
            // borderRadius on the same view is what makes the rounded corners
            // render with a visible seam/gap on Android. Nothing here needs
            // clipping (the content sits comfortably inside the bounds), so the
            // border is left free to draw a clean, unbroken ring.
          },
          style,
        ]}
      >
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: size * 0.075,
            left: size * 0.075,
            right: size * 0.075,
            bottom: size * 0.075,
            borderRadius: radius * 0.75,
            borderWidth: 1,
            borderColor: 'rgba(227,207,154,0.2)',
          }}
        />
        {content}
      </View>
    );
  }

  return (
    // The gradient/pattern plate is a separate, clipped layer from `content`: the
    // Nastaliq glyph's real ink extent can run past the line-height box the text
    // style declares (especially at small sizes, like the tab bar's raised mark),
    // and clipping it to the plate's exact bounds crops its lower curls. Keeping
    // `content` outside that clip lets it paint its full, correctly centred
    // extent — any sliver past the plate edge just shows instead of being cut off.
    <View style={[{ width: size, height: size }, style]}>
      <GradientPanel tile={0} radius={radius} style={StyleSheet.absoluteFill}>
        <JaliPattern tile={size} opacity={theme.isDark ? 0.14 : 0.22} />
      </GradientPanel>
      {content}
    </View>
  );
}
