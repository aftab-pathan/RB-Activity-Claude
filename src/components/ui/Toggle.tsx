import { useEffect } from 'react';
import { Pressable } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '@/theme';

export type ToggleProps = {
  value: boolean;
  onValueChange: (value: boolean) => void;
  accessibilityLabel: string;
  accessibilityHint?: string;
  disabled?: boolean;
};

const TRACK_WIDTH = 46;
const TRACK_HEIGHT = 27;
const KNOB = 21;
const PADDING = 3;

/**
 * The switch from the design: a 46×27 track with a 21pt knob.
 *
 * Hand-rolled rather than `RN.Switch` because the platform switches cannot be
 * tinted to the maroon/gold palette consistently across iOS and Android, and the
 * design uses this control inside a larger pressable row.
 */
export function Toggle({
  value,
  onValueChange,
  accessibilityLabel,
  accessibilityHint,
  disabled = false,
}: ToggleProps): React.JSX.Element {
  const theme = useTheme();
  const progress = useSharedValue(value ? 1 : 0);

  useEffect(() => {
    // Driven by the prop, so the switch stays correct when the value changes from
    // outside a press (a reminder cancelled elsewhere, a store rehydration).
    progress.value = withTiming(value ? 1 : 0, { duration: theme.motion.fast });
  }, [value, progress, theme.motion.fast]);

  const trackStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      progress.value,
      [0, 1],
      [theme.colors.borderStrong, theme.colors.primary],
    ),
  }));

  const knobStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: progress.value * (TRACK_WIDTH - KNOB - PADDING * 2) }],
  }));

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value, disabled }}
      accessibilityLabel={accessibilityLabel}
      {...(accessibilityHint ? { accessibilityHint } : {})}
      disabled={disabled}
      onPress={() => onValueChange(!value)}
      hitSlop={theme.hitSlop}
      style={{ opacity: disabled ? 0.5 : 1 }}
    >
      <Animated.View
        style={[
          {
            width: TRACK_WIDTH,
            height: TRACK_HEIGHT,
            borderRadius: theme.radii.pill,
            padding: PADDING,
            justifyContent: 'center',
          },
          trackStyle,
        ]}
      >
        <Animated.View
          style={[
            {
              width: KNOB,
              height: KNOB,
              borderRadius: theme.radii.pill,
              backgroundColor: '#FCFAF5',
            },
            theme.elevation.sm,
            knobStyle,
          ]}
        />
      </Animated.View>
    </Pressable>
  );
}
