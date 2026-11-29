import * as Notifications from 'expo-notifications';

import { NOTIFICATION_CHANNELS, REMINDER_LEAD_MINUTES } from '@/config/constants';
import { type RabbaniEvent, eventCategoryLabel } from '@/data/models';
import { AppError, type Result, err, ok } from '@/lib/result';
import { formatTime } from '@/lib/datetime';
import { useReminderStore, type Reminder } from '@/store/reminderStore';
import { useNotificationInboxStore } from '@/store/notificationInboxStore';

import { ensureNotificationPermission, type PermissionOutcome } from './permissions';
import { registerForPushNotifications } from './push';
import type { NotificationPayload } from './types';

/**
 * Event reminders.
 *
 * Today reminders are scheduled locally: the OS holds a one-shot notification for
 * `event start − 30 minutes`, which works with dummy data, offline, and with no
 * backend at all. That is deliberate — a push-only design would mean no reminders
 * until the server exists, and would still fail for users who are offline.
 *
 * A separate server-driven push now exists for reschedule/cancel *notices*
 * (`kind: 'eventUpdate'`, sent by `supabase/functions/push-fanout` — see
 * `docs/PUSH_NOTIFICATIONS.md`), but the T-30 reminder itself stays local-only for
 * now. If the reminder is ever pushed too, the plan is belt-and-braces rather than
 * a rewrite:
 *  - the local schedule stays as the reliable path;
 *  - the backend pushes the same reminder with `collapse_id` / `tag` set to the
 *    event id, so the OS de-duplicates the two;
 *  - `syncReminders()` (called on every event refresh) reschedules when the backend
 *    moves an event and cancels when it is cancelled or has passed.
 */

export type ReminderOutcome =
  | { status: 'scheduled'; reminder: Reminder }
  | { status: 'cancelled' }
  | { status: 'permission'; outcome: Exclude<PermissionOutcome, 'granted'> }
  | { status: 'tooLate' };

export function reminderFireDate(event: RabbaniEvent): Date {
  return new Date(new Date(event.startsAt).getTime() - REMINDER_LEAD_MINUTES * 60 * 1000);
}

/** A reminder is only useful if its fire time is still in the future. */
export function canScheduleReminder(event: RabbaniEvent, now: Date = new Date()): boolean {
  if (event.cancelled) return false;
  return reminderFireDate(event).getTime() > now.getTime();
}

function reminderContent(event: RabbaniEvent): Notifications.NotificationContentInput {
  const payload: NotificationPayload = {
    kind: 'eventReminder',
    eventId: event.id,
    href: `/event/${event.id}`,
  };
  const speaker = event.speakerDetails ? `${event.speakerDetails} · ` : '';
  return {
    title: `${event.title} starts in ${REMINDER_LEAD_MINUTES} minutes`,
    body: `${speaker}${event.venue.name}, ${event.venue.city}`,
    subtitle: eventCategoryLabel(event.category),
    data: payload as unknown as Record<string, unknown>,
    sound: 'default',
    badge: 1,
  };
}

export async function scheduleEventReminder(
  event: RabbaniEvent,
  now: Date = new Date(),
): Promise<Result<ReminderOutcome>> {
  if (!canScheduleReminder(event, now)) {
    return ok({ status: 'tooLate' });
  }

  const permission = await ensureNotificationPermission();
  if (permission !== 'granted') {
    return ok({ status: 'permission', outcome: permission });
  }

  // This is often the first time permission is granted (the per-event "Notify Me"
  // path never visits Settings), so make sure the device is registered for push too.
  void registerForPushNotifications();

  try {
    // Replace any existing schedule so toggling twice cannot double-book.
    await cancelEventReminder(event.id);

    const fireAt = reminderFireDate(event);
    const notificationId = await Notifications.scheduleNotificationAsync({
      content: reminderContent(event),
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: fireAt,
        channelId: NOTIFICATION_CHANNELS.eventReminders,
      },
    });

    const reminder: Reminder = {
      eventId: event.id,
      notificationId,
      fireAt: fireAt.toISOString(),
      eventStartsAt: event.startsAt,
    };
    useReminderStore.getState().add(reminder);

    useNotificationInboxStore.getState().add({
      id: `reminder-set-${event.id}-${fireAt.getTime()}`,
      kind: 'eventReminder',
      title: `Reminder set for ${event.title}`,
      body: `You'll be notified ${REMINDER_LEAD_MINUTES} minutes before, at ${formatTime(
        fireAt.toISOString(),
      )}.`,
      at: new Date().toISOString(),
      read: false,
      href: `/event/${event.id}`,
    });

    return ok({ status: 'scheduled', reminder });
  } catch (error) {
    return err(new AppError('unknown', 'The reminder could not be set.', { cause: error }));
  }
}

export async function cancelEventReminder(eventId: string): Promise<void> {
  const existing = useReminderStore.getState().get(eventId);
  if (!existing) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(existing.notificationId);
  } catch {
    // Already fired or already cancelled by the OS — the store still needs clearing.
  }
  useReminderStore.getState().remove(eventId);
}

export async function toggleEventReminder(
  event: RabbaniEvent,
  now: Date = new Date(),
): Promise<Result<ReminderOutcome>> {
  if (useReminderStore.getState().has(event.id)) {
    await cancelEventReminder(event.id);
    return ok({ status: 'cancelled' });
  }
  return scheduleEventReminder(event, now);
}

/**
 * Reconciles stored reminders against the latest events.
 *
 * Called whenever the event list refreshes, so that a backend-driven change to an
 * event's time, or its cancellation, is reflected in the OS schedule. This is the
 * hook that makes local reminders correct once events stop being static.
 */
export async function syncReminders(
  events: readonly RabbaniEvent[],
  now: Date = new Date(),
): Promise<void> {
  const store = useReminderStore.getState();
  const byId = new Map(events.map((event) => [event.id, event]));

  await Promise.all(
    store.all().map(async (reminder) => {
      const event = byId.get(reminder.eventId);

      // Event disappeared, was cancelled, or its reminder time has passed.
      if (!event || event.cancelled || new Date(reminder.fireAt).getTime() <= now.getTime()) {
        if (!event || event.cancelled) await cancelEventReminder(reminder.eventId);
        else if (new Date(event.startsAt).getTime() < now.getTime()) {
          store.remove(reminder.eventId);
        }
        return;
      }

      // Event moved: reschedule against the new start time.
      if (event.startsAt !== reminder.eventStartsAt) {
        await scheduleEventReminder(event, now);
      }
    }),
  );
}

/** Diagnostics for the Settings screen and for tests. */
export async function listScheduledReminders(): Promise<Notifications.NotificationRequest[]> {
  return Notifications.getAllScheduledNotificationsAsync();
}

export async function cancelAllReminders(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  useReminderStore.getState().clear();
}
