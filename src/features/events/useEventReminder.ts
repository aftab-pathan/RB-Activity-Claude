import { useCallback, useState } from 'react';
import { Alert } from 'react-native';

import { REMINDER_LEAD_MINUTES } from '@/config/constants';
import type { RabbaniEvent } from '@/data/models';
import { useToast } from '@/components/feedback/Toast';
import { formatTime } from '@/lib/datetime';
import {
  canScheduleReminder,
  cancelEventReminder,
  reminderFireDate,
  scheduleEventReminder,
} from '@/notifications/scheduler';
import { openSystemNotificationSettings } from '@/notifications/permissions';
import { useReminderStore } from '@/store/reminderStore';
import { useSettingsStore } from '@/store/settingsStore';

export type EventReminderController = {
  enabled: boolean;
  /** False when the event has already started or is within the reminder window. */
  available: boolean;
  busy: boolean;
  toggle: () => Promise<void>;
  subtitle: string;
};

/**
 * Owns the "Notify Me" interaction: permission, scheduling, undo and the copy that
 * goes with each state. Screens render the control; this decides what it does.
 */
export function useEventReminder(event: RabbaniEvent | undefined): EventReminderController {
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  const enabled = useReminderStore((state) => (event ? Boolean(state.reminders[event.id]) : false));
  const remindersAllowed = useSettingsStore((state) => state.notifications.eventReminders);

  const available = event ? canScheduleReminder(event) : false;

  const toggle = useCallback(async () => {
    if (!event || busy) return;
    setBusy(true);
    try {
      if (enabled) {
        await cancelEventReminder(event.id);
        toast.show({
          message: `Reminder removed for ${event.title}`,
          action: {
            label: 'Undo',
            onPress: () => {
              void scheduleEventReminder(event);
            },
          },
        });
        return;
      }

      if (!remindersAllowed) {
        Alert.alert(
          'Event reminders are off',
          'Turn on “Event reminders” in Settings to be notified before a program.',
        );
        return;
      }

      const result = await scheduleEventReminder(event);
      if (!result.ok) {
        toast.show({ message: result.error.message, tone: 'danger' });
        return;
      }

      switch (result.value.status) {
        case 'scheduled':
          toast.show({
            message: `Reminder set for ${event.title}`,
            action: {
              label: 'Undo',
              onPress: () => {
                void cancelEventReminder(event.id);
              },
            },
          });
          break;
        case 'permission':
          Alert.alert(
            'Notifications are turned off',
            result.value.outcome === 'blocked'
              ? 'Rabbani Activities needs notification permission to remind you before a program. You can turn it on in your device settings.'
              : 'Rabbani Activities needs notification permission to remind you before a program.',
            result.value.outcome === 'blocked'
              ? [
                  { text: 'Not now', style: 'cancel' },
                  { text: 'Open settings', onPress: () => void openSystemNotificationSettings() },
                ]
              : [{ text: 'OK' }],
          );
          break;
        case 'tooLate':
          toast.show({ message: 'This program is too close to set a reminder.' });
          break;
        default:
          break;
      }
    } finally {
      setBusy(false);
    }
  }, [busy, enabled, event, remindersAllowed, toast]);

  const subtitle = !event
    ? ''
    : !available
      ? 'This program has already begun'
      : enabled
        ? `You'll be reminded at ${formatTime(reminderFireDate(event).toISOString())}`
        : `Get a reminder ${REMINDER_LEAD_MINUTES} minutes before the program`;

  return { enabled, available, busy, toggle, subtitle };
}
