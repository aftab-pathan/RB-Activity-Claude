import { Bell } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { Toggle } from '@/components/ui/Toggle';
import type { EventReminderController } from '@/features/events/useEventReminder';
import { useTheme } from '@/theme';

/** The "Notify Me" row on an event: a large tap target with a switch on the end. */
export function NotifyMeCard({
  controller,
}: {
  controller: EventReminderController;
}): React.JSX.Element {
  const theme = useTheme();
  const { enabled, available, busy, toggle, subtitle } = controller;

  const activeBg = theme.isDark ? theme.colors.accentSoft : 'rgba(198,161,91,0.14)';

  return (
    <Pressable
      onPress={() => void toggle()}
      disabled={!available || busy}
      accessibilityRole="switch"
      accessibilityState={{ checked: enabled, disabled: !available || busy }}
      accessibilityLabel={enabled ? 'Reminder is on' : 'Notify me'}
      accessibilityHint={subtitle}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 13,
        padding: 16,
        paddingVertical: 15,
        borderRadius: theme.radii.lg,
        borderWidth: 1,
        borderColor: enabled ? theme.colors.accent : theme.colors.border,
        backgroundColor: enabled ? activeBg : theme.colors.background,
        opacity: available ? 1 : 0.55,
      }}
    >
      <View
        style={{
          width: 40,
          height: 40,
          borderRadius: theme.radii.pill,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: enabled ? theme.colors.accent : theme.colors.primarySoft,
        }}
      >
        <Bell
          size={19}
          color={enabled ? theme.colors.onAccent : theme.colors.primary}
          strokeWidth={1.7}
        />
      </View>

      <View style={{ flex: 1 }}>
        <Text variant="title" style={{ marginBottom: 4 }}>
          {enabled ? 'Reminder is on' : 'Notify Me'}
        </Text>
        <Text variant="caption" color={enabled ? 'accentInk' : 'textMuted'}>
          {subtitle}
        </Text>
      </View>

      {/* The switch mirrors the row; the row itself is the accessible control. */}
      <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no">
        <Toggle
          value={enabled}
          onValueChange={() => void toggle()}
          accessibilityLabel="Event reminder"
          disabled={!available}
        />
      </View>
    </Pressable>
  );
}
