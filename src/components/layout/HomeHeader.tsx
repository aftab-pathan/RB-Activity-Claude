import { Bell, Megaphone } from 'lucide-react-native';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from '@/components/ui/IconButton';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/theme';
import { fonts } from '@/theme/typography';

import { GradientPanel } from './GradientPanel';

export type HomeHeaderProps = {
  onOpenNotifications: () => void;
  /** Shows the gold dot on the bell. */
  hasUnread: boolean;
  unreadCount: number;
  onOpenAnnouncements: () => void;
  /** Shows the gold dot on the announcements button. */
  hasUnreadAnnouncements: boolean;
};

/**
 * The maroon home header: the app name on the leading edge, with the
 * announcements and (reminders) notifications buttons grouped on the trailing
 * edge.
 */
export function HomeHeader({
  onOpenNotifications,
  hasUnread,
  unreadCount,
  onOpenAnnouncements,
  hasUnreadAnnouncements,
}: HomeHeaderProps): React.JSX.Element {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <GradientPanel
      tile={300}
      style={{
        paddingTop: insets.top + 18,
        paddingBottom: 22,
        paddingHorizontal: 22,
        borderBottomLeftRadius: theme.radii.sheet,
        borderBottomRightRadius: theme.radii.sheet,
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <View style={{ flex: 1 }}>
          {/* <Text variant="caption" style={{ color: theme.colors.accent, marginBottom: 7 }}>
            Assalamu Alaikum
          </Text> */}
          <Text
            style={{
              fontFamily: fonts.display,
              fontSize: 25,
              lineHeight: 29,
              color: '#FCFAF5',
              letterSpacing: 0.25,
            }}
          >
            Rabbani Activities
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 11 }}>
            {/* <View style={{ width: 16, height: 1, backgroundColor: theme.colors.accent }} /> */}
            <Text
              variant="overline"
              style={{ color: 'rgba(227,207,154,0.78)', letterSpacing: 1.4 }}
            >
              Programs · Kalam · Shijra
            </Text>
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View>
            <IconButton
              onPress={onOpenAnnouncements}
              accessibilityLabel={
                hasUnreadAnnouncements ? 'Announcements, unread' : 'Announcements'
              }
              size={40}
              tone="translucent"
            >
              <Megaphone size={19} color="#F3EEE4" strokeWidth={1.7} />
            </IconButton>
            {hasUnreadAnnouncements ? (
              <View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  top: 6,
                  right: 7,
                  width: 8,
                  height: 8,
                  borderRadius: 4,
                  backgroundColor: theme.colors.accent,
                  borderWidth: 1.5,
                  borderColor: '#5C1A28',
                }}
              />
            ) : null}
          </View>

          <View>
            <IconButton
              onPress={onOpenNotifications}
              accessibilityLabel={
                unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'
              }
              size={40}
              tone="translucent"
            >
              <Bell size={19} color="#F3EEE4" strokeWidth={1.7} />
            </IconButton>
            {hasUnread ? (
              <View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  top: 6,
                  right: 7,
                  width: 8,
                  height: 8,
                  borderRadius: 4,
                  backgroundColor: theme.colors.accent,
                  borderWidth: 1.5,
                  borderColor: '#5C1A28',
                }}
              />
            ) : null}
          </View>
        </View>
      </View>
    </GradientPanel>
  );
}
