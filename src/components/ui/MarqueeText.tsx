import { useEffect, useState } from 'react';
import { View, type LayoutChangeEvent } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { Text, type TextProps } from './Text';

/** Gap between the looping copies of the text, in px. */
const GAP = 40;
/** Scroll speed — kept slow and even so it reads like a ticker, not a glitch. */
const PIXELS_PER_SECOND = 34;
/** Dwell time before the first scroll, so a short glance still catches the start. */
const PAUSE_MS = 1500;
/**
 * How far a title is allowed to shrink to fit on one line before giving up on
 * shrinking and scrolling instead. 0.8 keeps the smallest size still comfortably
 * legible — a title that would need to go smaller than this scrolls at full size
 * instead of becoming a squint-to-read sliver of text.
 */
const DEFAULT_MIN_FONT_SCALE = 0.8;

export type MarqueeTextProps = Omit<TextProps, 'numberOfLines' | 'children'> & {
  children: string;
  /** See `DEFAULT_MIN_FONT_SCALE`. */
  minFontScale?: number;
};

/**
 * A single line of text — an event title, a Kalam title/author, a book
 * title/author — that has no natural place to wrap, sized to stay fully
 * readable instead of ending in a permanent "…":
 *
 *  1. Fits as-is → renders as plain, static text. No measuring cost is paid
 *     beyond the one-time layout pass every card already does.
 *  2. Slightly too long → shrinks down to `minFontScale`, same as the OS's own
 *     "auto-shrink" text behaviour. Still static, no motion.
 *  3. Too long even at that floor → scrolls left, ticker-style, at full size
 *     instead of shrinking into illegibility.
 *
 * Only case 3 animates, and only for the title that actually needs it — a list
 * of ordinary-length titles costs nothing extra.
 */
export function MarqueeText({
  children,
  style,
  minFontScale = DEFAULT_MIN_FONT_SCALE,
  ...rest
}: MarqueeTextProps): React.JSX.Element {
  const [containerWidth, setContainerWidth] = useState<number | null>(null);
  const [textWidth, setTextWidth] = useState<number | null>(null);
  const translateX = useSharedValue(0);

  const measured = containerWidth != null && textWidth != null && textWidth > 0;
  // How much the text would need to shrink to fit its container, capped at 1
  // (never "shrink" past its natural size).
  const fitScale = measured ? Math.min(1, containerWidth / textWidth) : 1;
  const fitsAsIs = !measured || fitScale >= 1;
  const canShrinkToFit = measured && !fitsAsIs && fitScale >= minFontScale;
  const mustScroll = measured && !fitsAsIs && !canShrinkToFit;

  useEffect(() => {
    if (!mustScroll || textWidth == null) return;
    const distance = textWidth + GAP;
    const duration = (distance / PIXELS_PER_SECOND) * 1000;

    translateX.value = 0;
    translateX.value = withDelay(
      PAUSE_MS,
      withRepeat(withTiming(-distance, { duration, easing: Easing.linear }), -1, false),
    );

    return () => cancelAnimation(translateX);
  }, [mustScroll, textWidth, translateX]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const onContainerLayout = (event: LayoutChangeEvent): void => {
    setContainerWidth(event.nativeEvent.layout.width);
  };

  // Measured off-screen, unconstrained, so its layout width is the text's true
  // single-line width at full size rather than whatever the visible container
  // (or a native font-shrink) would render it at.
  const onMeasureLayout = (event: LayoutChangeEvent): void => {
    setTextWidth(event.nativeEvent.layout.width);
  };

  return (
    <View
      onLayout={onContainerLayout}
      style={{ overflow: 'hidden' }}
      accessible
      accessibilityLabel={children}
    >
      {mustScroll ? (
        <Animated.View
          style={[{ flexDirection: 'row' }, animatedStyle]}
          importantForAccessibility="no-hide-descendants"
        >
          <Text numberOfLines={1} style={[style, { paddingRight: GAP }]} {...rest}>
            {children}
          </Text>
          <Text numberOfLines={1} style={style} {...rest}>
            {children}
          </Text>
        </Animated.View>
      ) : (
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit={canShrinkToFit}
          minimumFontScale={canShrinkToFit ? minFontScale : undefined}
          style={style}
          {...rest}
        >
          {children}
        </Text>
      )}

      {/* Invisible measuring pass — runs once per text/width change, never repaints
          anything visible. `position: absolute` keeps it out of layout flow so it
          can grow past the container instead of wrapping. */}
      {textWidth == null ? (
        <View
          pointerEvents="none"
          style={{ position: 'absolute', opacity: 0 }}
          importantForAccessibility="no-hide-descendants"
          onLayout={onMeasureLayout}
        >
          <Text numberOfLines={1} style={style} {...rest}>
            {children}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
