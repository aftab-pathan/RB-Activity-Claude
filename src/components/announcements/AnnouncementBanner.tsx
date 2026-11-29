import { ChevronRight, Megaphone } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import type { Announcement } from '@/data/models';
import { useTheme } from '@/theme';

/** The promoted announcement at the top of Home. */
export function AnnouncementBanner({
  announcement,
  onPress,
}: {
  announcement: Announcement;
  onPress: () => void;
}): React.JSX.Element {
  const theme = useTheme();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Announcement: ${announcement.summary}`}
      accessibilityHint="Opens the announcement"
      style={({ pressed }) => [
        {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 13,
          padding: 15,
          paddingVertical: 14,
          borderRadius: 18,
          borderWidth: 1,
          borderColor: pressed ? theme.colors.accent : theme.colors.accentSoft,
          backgroundColor: theme.colors.surfaceAlt,
        },
        theme.elevation.sm,
      ]}
    >
      <View
        style={{
          width: 38,
          height: 38,
          borderRadius: theme.radii.pill,
          backgroundColor: theme.colors.accentSoft,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Megaphone size={18} color={theme.colors.accentInk} strokeWidth={1.8} />
      </View>

      <View style={{ flex: 1, minWidth: 0 }}>
        <Text variant="overline" style={{ color: theme.colors.accentInk, marginBottom: 5 }}>
          Announcement
        </Text>
        <Text variant="bodyStrong" numberOfLines={2}>
          {announcement.summary}
        </Text>
      </View>

      <ChevronRight size={18} color={theme.colors.accentInk} strokeWidth={1.9} />
    </Pressable>
  );
}
