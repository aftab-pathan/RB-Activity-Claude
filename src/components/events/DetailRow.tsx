import { View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { useTheme } from '@/theme';

/** A labelled fact row: icon, uppercase label, value. Used on the event detail. */
export function DetailRow({
  icon,
  label,
  value,
  last = false,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  last?: boolean;
}): React.JSX.Element {
  const theme = useTheme();

  return (
    <View
      accessible
      accessibilityLabel={`${label}: ${value}`}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingVertical: 12,
        ...(last ? {} : { borderBottomWidth: 1, borderBottomColor: theme.colors.divider }),
      }}
    >
      {icon}
      <View style={{ flex: 1 }}>
        <Text variant="overline" color="textMuted" style={{ marginBottom: 5 }}>
          {label}
        </Text>
        <Text variant="title" style={{ fontSize: 14.5 }}>
          {value}
        </Text>
      </View>
    </View>
  );
}
