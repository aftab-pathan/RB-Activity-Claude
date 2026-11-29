import { BellOff } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { FlatList, Pressable, View } from 'react-native';

import { EmptyState } from '@/components/feedback/EmptyState';
import { AppHeader } from '@/components/layout/AppHeader';
import { Screen } from '@/components/layout/Screen';
import { Text } from '@/components/ui/Text';
import { formatRelativeDateTime } from '@/lib/datetime';
import { useNotificationInboxStore } from '@/store/notificationInboxStore';
import { useTheme } from '@/theme';

/**
 * The notification inbox.
 *
 * Entries are written on-device when a reminder is set or delivered, so this list
 * works offline and does not wait on a backend endpoint. Push notifications, once
 * connected, land here through the same path.
 */
export default function NotificationsScreen(): React.JSX.Element {
  const theme = useTheme();
  const router = useRouter();

  const items = useNotificationInboxStore((state) => state.items);
  const markAllRead = useNotificationInboxStore((state) => state.markAllRead);
  const markRead = useNotificationInboxStore((state) => state.markRead);

  // Opening the inbox is the read receipt; the badge should clear on the way out.
  useEffect(() => () => markAllRead(), [markAllRead]);

  return (
    <Screen edges={['left', 'right']}>
      <AppHeader title="Notifications" subtitle="Event reminders" />

      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 18, paddingBottom: 32, gap: 11 }}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => {
              markRead(item.id);
              if (item.href) router.push(item.href as never);
            }}
            disabled={!item.href}
            accessibilityRole={item.href ? 'button' : 'text'}
            accessibilityLabel={`${item.title}. ${item.body}`}
            style={({ pressed }) => [
              {
                flexDirection: 'row',
                gap: 12,
                padding: 15,
                borderRadius: 18,
                borderWidth: 1,
                borderColor: item.read ? theme.colors.border : theme.colors.accentSoft,
                backgroundColor: theme.colors.surface,
                opacity: pressed ? 0.94 : 1,
              },
              theme.elevation.sm,
            ]}
          >
            <View
              style={{
                width: 36,
                height: 36,
                borderRadius: theme.radii.pill,
                backgroundColor: theme.colors.primarySoft,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <View
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: 4,
                  backgroundColor: item.read ? theme.colors.textFaint : theme.colors.accent,
                }}
              />
            </View>

            <View style={{ flex: 1, minWidth: 0 }}>
              <Text variant="bodyStrong" style={{ marginBottom: 4 }}>
                {item.title}
              </Text>
              <Text variant="caption" color="textMuted" style={{ lineHeight: 19 }}>
                {item.body}
              </Text>
              <Text
                variant="overline"
                style={{ color: theme.colors.accentInk, marginTop: 8, letterSpacing: 0.9 }}
              >
                {formatRelativeDateTime(item.at)}
              </Text>
            </View>
          </Pressable>
        )}
        ListEmptyComponent={
          <EmptyState
            icon={<BellOff size={24} color={theme.colors.accentInk} strokeWidth={1.6} />}
            title="Nothing to read yet"
            message="Turn on Notify Me for a program and your reminders will collect here."
            action={{ label: 'Browse events', onPress: () => router.replace('/(tabs)') }}
          />
        }
      />
    </Screen>
  );
}
