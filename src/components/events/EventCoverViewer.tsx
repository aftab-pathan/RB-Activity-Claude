import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { X, ZoomIn, ZoomOut } from 'lucide-react-native';
import { useEffect } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  FadeIn,
  FadeOut,
  runOnUI,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from '@/components/ui/IconButton';
import { Text } from '@/components/ui/Text';
import { type MediaSource, toImageSource } from '@/data/models';

const CHROME_BG = '#1F1A18';
const MIN_SCALE = 1;
const MAX_SCALE = 4;
const DOUBLE_TAP_SCALE = 2.5;

const clamp = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), max);

export type EventCoverViewerProps = {
  source: MediaSource;
  title: string;
  onClose: () => void;
};

/**
 * Full-screen viewer for an event's cover photo.
 *
 * A cover is often a scanned notice or a ledger, where the detail that matters is
 * only legible zoomed in — so this offers pinch/pan like the PDF viewer does, with
 * on-screen zoom buttons as the equivalent for anyone who can't pinch (the same
 * accessibility rule the PDF viewer follows). Dark-chromed regardless of theme, the
 * photo is the brightest thing on screen either way.
 */
export function EventCoverViewer({
  source,
  title,
  onClose,
}: EventCoverViewerProps): React.JSX.Element {
  const insets = useSafeAreaInsets();

  // While open, hardware back closes the viewer instead of leaving the details
  // screen underneath it.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [onClose]);

  const scale = useSharedValue(1);
  const startScale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);

  const settle = (): void => {
    'worklet';
    if (scale.value <= MIN_SCALE) {
      scale.value = withTiming(MIN_SCALE);
      translateX.value = withTiming(0);
      translateY.value = withTiming(0);
    }
  };

  const pinch = Gesture.Pinch()
    .onStart(() => {
      startScale.value = scale.value;
    })
    .onUpdate((event) => {
      scale.value = clamp(startScale.value * event.scale, MIN_SCALE, MAX_SCALE);
    })
    .onEnd(settle);

  const pan = Gesture.Pan()
    .onStart(() => {
      startX.value = translateX.value;
      startY.value = translateY.value;
    })
    .onUpdate((event) => {
      if (scale.value <= MIN_SCALE) return;
      translateX.value = startX.value + event.translationX;
      translateY.value = startY.value + event.translationY;
    });

  const doubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd(() => {
      const next = scale.value > MIN_SCALE ? MIN_SCALE : DOUBLE_TAP_SCALE;
      scale.value = withTiming(next);
      if (next === MIN_SCALE) {
        translateX.value = withTiming(0);
        translateY.value = withTiming(0);
      }
    });

  const composedGesture = Gesture.Simultaneous(pinch, pan, doubleTap);

  const imageStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
    ],
  }));

  // Reanimated shared values are a deliberate escape hatch from React's render
  // purity — `.value` is mutated directly by design (as in `settle` and the
  // gesture callbacks above), including from a plain event handler like the zoom
  // buttons' `onPress`. The lint rule that flags mutation has no way to know that,
  // since it isn't inlined into a Gesture callback it recognises.
  /* eslint-disable react-hooks/immutability */
  const zoomTo = (next: number): void => {
    'worklet';
    scale.value = withTiming(next);
    if (next === MIN_SCALE) {
      translateX.value = withTiming(0);
      translateY.value = withTiming(0);
    }
  };
  /* eslint-enable react-hooks/immutability */

  const zoomBy = (delta: number): void => {
    runOnUI(zoomTo)(clamp(scale.value + delta, MIN_SCALE, MAX_SCALE));
  };

  return (
    <Animated.View
      entering={FadeIn.duration(180)}
      exiting={FadeOut.duration(160)}
      style={[StyleSheet.absoluteFill, { backgroundColor: CHROME_BG }]}
    >
      <StatusBar style="light" />

      <GestureDetector gesture={composedGesture}>
        <Animated.View style={[StyleSheet.absoluteFill, imageStyle]}>
          <Image
            source={toImageSource(source)}
            contentFit="contain"
            style={StyleSheet.absoluteFill}
            accessibilityIgnoresInvertColors
            accessibilityLabel={`Full-screen cover image for ${title}`}
          />
        </Animated.View>
      </GestureDetector>

      <View
        pointerEvents="box-none"
        style={{
          position: 'absolute',
          top: insets.top + 10,
          left: 14,
          right: 14,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
        }}
      >
        <IconButton onPress={onClose} accessibilityLabel="Close" tone="translucent" size={38}>
          <X size={18} color="#F3EEE4" strokeWidth={2} />
        </IconButton>
        <Text
          numberOfLines={1}
          variant="caption"
          style={{ color: 'rgba(243,238,228,0.75)', flex: 1 }}
        >
          {title}
        </Text>
      </View>

      <View
        pointerEvents="box-none"
        style={{
          position: 'absolute',
          bottom: insets.bottom + 20,
          left: 0,
          right: 0,
          flexDirection: 'row',
          justifyContent: 'center',
          gap: 12,
        }}
      >
        <IconButton
          onPress={() => zoomBy(-0.6)}
          accessibilityLabel="Zoom out"
          tone="translucent"
          size={42}
        >
          <ZoomOut size={19} color="#E3CF9A" strokeWidth={2} />
        </IconButton>
        <IconButton
          onPress={() => zoomBy(0.6)}
          accessibilityLabel="Zoom in"
          tone="translucent"
          size={42}
        >
          <ZoomIn size={19} color="#E3CF9A" strokeWidth={2} />
        </IconButton>
      </View>
    </Animated.View>
  );
}
