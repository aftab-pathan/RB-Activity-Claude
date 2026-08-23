import { useEffect } from 'react';
import { View, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '@/theme';

export type SkeletonProps = {
  width?: number | `${number}%`;
  height?: number;
  radius?: number;
  style?: ViewStyle;
};

/** A single shimmering placeholder bar. Compose these into screen-shaped skeletons. */
export function Skeleton({
  width = '100%',
  height = 14,
  radius = 999,
  style,
}: SkeletonProps): React.JSX.Element {
  const theme = useTheme();
  const opacity = useSharedValue(0.35);

  useEffect(() => {
    opacity.value = withRepeat(withTiming(0.85, { duration: 800 }), -1, true);
  }, [opacity]);

  const animated = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        { width, height, borderRadius: radius, backgroundColor: theme.colors.skeleton },
        animated,
        style,
      ]}
    />
  );
}

/** The card-shaped skeleton used while the events list loads. */
export function SkeletonCard(): React.JSX.Element {
  const theme = useTheme();
  return (
    <View
      style={{
        borderRadius: theme.radii.card,
        borderWidth: 1,
        borderColor: theme.colors.border,
        backgroundColor: theme.colors.surface,
        overflow: 'hidden',
      }}
    >
      <Skeleton height={104} radius={0} />
      <View style={{ padding: 16, gap: 10 }}>
        <Skeleton width="70%" height={14} />
        <Skeleton width="45%" height={11} />
      </View>
    </View>
  );
}

/** The row-shaped skeleton used by the Kalam and Library lists. */
export function SkeletonRow(): React.JSX.Element {
  const theme = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 13, paddingVertical: 15 }}>
      <Skeleton width={40} height={40} radius={theme.radii.md} />
      <View style={{ flex: 1, gap: 8 }}>
        <Skeleton width="60%" height={14} />
        <Skeleton width="35%" height={11} />
      </View>
    </View>
  );
}
