import { View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { Text } from '@/components/ui/Text';
import { READER_FONT } from '@/theme/typography';
import { useTheme } from '@/theme';

export type FontSizeControlProps = {
  size: number;
  onIncrease: () => void;
  onDecrease: () => void;
  onReset: () => void;
  /** `bar` is the full-width strip on the reader; `compact` omits Reset. */
  variant?: 'bar' | 'compact';
};

/**
 * Reader text-size control.
 *
 * The chosen size is a global preference, not per-Kalam: someone who needs larger
 * text needs it everywhere, and it is the same value the Settings screen exposes.
 */
export function FontSizeControl({
  size,
  onIncrease,
  onDecrease,
  onReset,
  variant = 'bar',
}: FontSizeControlProps): React.JSX.Element {
  const theme = useTheme();

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 10,
        paddingVertical: 11,
        paddingHorizontal: 18,
        backgroundColor: theme.colors.surfaceAlt,
        ...(variant === 'bar'
          ? {
              borderTopWidth: 1,
              borderBottomWidth: 1,
              borderColor: theme.colors.border,
            }
          : { borderRadius: theme.radii.pill }),
      }}
    >
      <Text variant="caption" color="textMuted" weight="medium">
        Text size {size}px
      </Text>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
        <IconButton
          onPress={onDecrease}
          accessibilityLabel="Decrease text size"
          disabled={size <= READER_FONT.min}
          size={32}
        >
          <Text variant="title" style={{ color: theme.colors.primary, fontSize: 15 }}>
            −
          </Text>
        </IconButton>
        <IconButton
          onPress={onIncrease}
          accessibilityLabel="Increase text size"
          disabled={size >= READER_FONT.max}
          size={32}
        >
          <Text variant="title" style={{ color: theme.colors.primary, fontSize: 15 }}>
            +
          </Text>
        </IconButton>
        {variant === 'bar' ? (
          <Button label="Reset" variant="secondary" size="sm" onPress={onReset} />
        ) : null}
      </View>
    </View>
  );
}
