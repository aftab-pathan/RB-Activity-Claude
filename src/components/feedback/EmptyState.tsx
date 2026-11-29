import { View, type ViewStyle } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { JaliPattern } from '@/components/layout/JaliPattern';
import { useTheme } from '@/theme';

export type EmptyStateProps = {
  title: string;
  message: string;
  icon?: React.ReactNode;
  action?: { label: string; onPress: () => void };
  /** `panel` draws the dashed Jali-textured card; `plain` is bare centred text. */
  variant?: 'panel' | 'plain';
  style?: ViewStyle;
};

export function EmptyState({
  title,
  message,
  icon,
  action,
  variant = 'panel',
  style,
}: EmptyStateProps): React.JSX.Element {
  const theme = useTheme();

  return (
    <View
      accessibilityRole="summary"
      accessibilityLabel={`${title}. ${message}`}
      style={[
        {
          paddingVertical: variant === 'panel' ? 44 : 40,
          paddingHorizontal: 24,
          alignItems: 'center',
          ...(variant === 'panel'
            ? {
                borderWidth: 1,
                borderStyle: 'dashed',
                borderColor: theme.colors.borderStrong,
                borderRadius: theme.radii.card,
                backgroundColor: theme.colors.background,
                overflow: 'hidden',
              }
            : {}),
        },
        style,
      ]}
    >
      {variant === 'panel' ? (
        <JaliPattern tile={200} opacity={theme.isDark ? 0.06 : 0.4} variant="dark" />
      ) : null}

      {icon ? (
        <View
          style={{
            width: 52,
            height: 52,
            borderRadius: theme.radii.pill,
            backgroundColor: theme.colors.accentSoft,
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 14,
          }}
        >
          {icon}
        </View>
      ) : null}

      <Text variant="h2" align="center" style={{ marginBottom: 6 }}>
        {title}
      </Text>
      <Text variant="caption" color="textMuted" align="center" style={{ maxWidth: 240 }}>
        {message}
      </Text>

      {action ? (
        <Button
          label={action.label}
          onPress={action.onPress}
          variant="secondary"
          size="sm"
          style={{ marginTop: 18 }}
        />
      ) : null}
    </View>
  );
}
