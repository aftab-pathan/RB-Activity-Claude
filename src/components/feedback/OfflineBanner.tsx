import { CloudOff } from 'lucide-react-native';
import { View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';

import { Text } from '@/components/ui/Text';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { useTheme } from '@/theme';

/**
 * A quiet strip shown while the device is offline.
 *
 * It is informational, not blocking: cached content and bundled documents remain
 * fully usable, so the app never puts an offline wall in front of the reader.
 */
export function OfflineBanner(): React.JSX.Element | null {
  const theme = useTheme();
  const online = useOnlineStatus();

  if (online) return null;

  return (
    <Animated.View entering={FadeInUp.duration(200)} exiting={FadeOutUp.duration(160)}>
      <View
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
          paddingVertical: 8,
          paddingHorizontal: 16,
          backgroundColor: theme.colors.accentSoft,
        }}
      >
        <CloudOff size={14} color={theme.colors.accentInk} strokeWidth={1.9} />
        <Text variant="caption" style={{ color: theme.colors.accentInk, flex: 1 }}>
          You are offline — showing saved content.
        </Text>
      </View>
    </Animated.View>
  );
}
