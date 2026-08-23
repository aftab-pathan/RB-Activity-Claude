import { Pressable, View, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme';

import { Text } from './Text';

export type Segment<T extends string> = { value: T; label: string };

export type SegmentedControlProps<T extends string> = {
  segments: readonly Segment<T>[];
  value: T;
  onChange: (value: T) => void;
  /** `fill` stretches segments equally; `hug` sizes them to their labels. */
  layout?: 'fill' | 'hug';
  style?: ViewStyle;
  accessibilityLabel?: string;
};

/** Upcoming/Past, Text/Image, Light/Dark/System — the recessed pill switcher. */
export function SegmentedControl<T extends string>({
  segments,
  value,
  onChange,
  layout = 'hug',
  style,
  accessibilityLabel,
}: SegmentedControlProps<T>): React.JSX.Element {
  const theme = useTheme();

  return (
    <View
      accessibilityRole="tablist"
      {...(accessibilityLabel ? { accessibilityLabel } : {})}
      style={[
        {
          flexDirection: 'row',
          gap: 4,
          padding: 3,
          backgroundColor: theme.colors.surfaceAlt,
          borderRadius: theme.radii.pill,
          alignSelf: layout === 'fill' ? 'stretch' : 'flex-start',
        },
        style,
      ]}
    >
      {segments.map((segment) => {
        const selected = segment.value === value;
        return (
          <Pressable
            key={segment.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={segment.label}
            onPress={() => onChange(segment.value)}
            style={{
              flex: layout === 'fill' ? 1 : 0,
              height: 32,
              paddingHorizontal: 14,
              borderRadius: theme.radii.pill,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: selected ? theme.colors.primary : 'transparent',
            }}
          >
            <Text
              variant="label"
              color="inherit"
              weight="semibold"
              numberOfLines={1}
              style={{ color: selected ? theme.colors.onPrimary : theme.colors.textMuted }}
            >
              {segment.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
