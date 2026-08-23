import { ChevronLeft } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from '@/components/ui/IconButton';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/theme';

export type AppHeaderProps = {
  title: string;
  subtitle?: string;
  /** Rendered at the trailing edge, e.g. the "Full screen" button on a Kalam. */
  action?: React.ReactNode;
  /** Omit the back button for screens reached from a tab. */
  showBack?: boolean;
  onBack?: () => void;
};

/** The pale header used by every screen pushed on top of a tab. */
export function AppHeader({
  title,
  subtitle,
  action,
  showBack = true,
  onBack,
}: AppHeaderProps): React.JSX.Element {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const goBack = (): void => {
    if (onBack) {
      onBack();
      return;
    }
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)');
  };

  return (
    <View
      style={{
        paddingTop: insets.top + 10,
        paddingBottom: 14,
        paddingHorizontal: 16,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        backgroundColor: theme.colors.background,
        borderBottomWidth: 1,
        borderBottomColor: theme.colors.border,
      }}
    >
      {showBack ? (
        <IconButton onPress={goBack} accessibilityLabel="Go back" size={38}>
          <ChevronLeft size={19} color={theme.colors.primary} strokeWidth={1.9} />
        </IconButton>
      ) : null}

      <View style={{ flex: 1, minWidth: 0 }}>
        <Text variant="h3" numberOfLines={1} accessibilityRole="header">
          {title}
        </Text>
        {subtitle ? (
          <Text variant="caption" color="textMuted" numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>

      {action}
    </View>
  );
}
