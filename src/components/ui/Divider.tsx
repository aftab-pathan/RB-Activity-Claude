import { View, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme';

export function Divider({
  inset = 0,
  style,
}: {
  inset?: number;
  style?: ViewStyle;
}): React.JSX.Element {
  const theme = useTheme();
  return (
    <View
      style={[{ height: 1, backgroundColor: theme.colors.divider, marginHorizontal: inset }, style]}
    />
  );
}
