import * as Notifications from 'expo-notifications';

import { REMINDER_LEAD_MINUTES } from '@/config/constants';
import {
  canScheduleReminder,
  cancelEventReminder,
  reminderFireDate,
  scheduleEventReminder,
  syncReminders,
  toggleEventReminder,
} from '@/notifications/scheduler';
import { useNotificationInboxStore } from '@/store/notificationInboxStore';
import { useReminderStore } from '@/store/reminderStore';

import { makeEvent } from './support/fakeDataSource';

const NOW = new Date('2026-08-18T12:00:00.000Z');
const scheduleMock = Notifications.scheduleNotificationAsync as jest.Mock;
const cancelMock = Notifications.cancelScheduledNotificationAsync as jest.Mock;
const permissionsMock = Notifications.getPermissionsAsync as jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
  scheduleMock.mockResolvedValue('notif-1');
  permissionsMock.mockResolvedValue({ granted: true, canAskAgain: true });
  useReminderStore.getState().clear();
  useNotificationInboxStore.getState().clear();
});

describe('reminder timing', () => {
  it('fires exactly 30 minutes before the program starts', () => {
    const event = makeEvent({ id: 'e', startsAt: '2026-08-18T20:30:00.000Z' });
    expect(reminderFireDate(event).toISOString()).toBe('2026-08-18T20:00:00.000Z');
    expect(REMINDER_LEAD_MINUTES).toBe(30);
  });

  it('refuses events whose reminder window has already passed', () => {
    // Starts in 20 minutes: the 30-minute reminder is already in the past.
    const soon = makeEvent({ id: 'soon', startsAt: '2026-08-18T12:20:00.000Z' });
    expect(canScheduleReminder(soon, NOW)).toBe(false);
  });

  it('refuses cancelled events', () => {
    const cancelled = makeEvent({
      id: 'x',
      startsAt: '2026-08-20T12:00:00.000Z',
      cancelled: true,
    });
    expect(canScheduleReminder(cancelled, NOW)).toBe(false);
  });
});

describe('scheduling', () => {
  const event = makeEvent({ id: 'evt-1', startsAt: '2026-08-20T15:00:00.000Z' });

  it('schedules a dated one-shot and records it', async () => {
    const result = await scheduleEventReminder(event, NOW);

    expect(result.ok).toBe(true);
    expect(scheduleMock).toHaveBeenCalledTimes(1);
    const call = scheduleMock.mock.calls[0][0];
    expect(call.trigger).toMatchObject({ type: 'date' });
    expect(new Date(call.trigger.date).toISOString()).toBe('2026-08-20T14:30:00.000Z');
    expect(call.content.data).toMatchObject({ kind: 'eventReminder', href: '/event/evt-1' });

    expect(useReminderStore.getState().has('evt-1')).toBe(true);
  });

  it('writes a confirmation into the in-app inbox', async () => {
    await scheduleEventReminder(event, NOW);
    expect(useNotificationInboxStore.getState().items[0]?.title).toContain('Reminder set');
  });

  it('never double-books when scheduled twice', async () => {
    await scheduleEventReminder(event, NOW);
    scheduleMock.mockResolvedValue('notif-2');
    await scheduleEventReminder(event, NOW);

    expect(cancelMock).toHaveBeenCalledWith('notif-1');
    expect(Object.keys(useReminderStore.getState().reminders)).toHaveLength(1);
    expect(useReminderStore.getState().get('evt-1')?.notificationId).toBe('notif-2');
  });

  it('reports the permission outcome instead of failing silently', async () => {
    permissionsMock.mockResolvedValue({ granted: false, canAskAgain: false });
    (Notifications.requestPermissionsAsync as jest.Mock).mockResolvedValue({
      granted: false,
      canAskAgain: false,
    });

    const result = await scheduleEventReminder(event, NOW);
    expect(result).toMatchObject({ ok: true, value: { status: 'permission', outcome: 'blocked' } });
    expect(scheduleMock).not.toHaveBeenCalled();
  });

  it('toggles off by cancelling the OS notification and clearing the record', async () => {
    await scheduleEventReminder(event, NOW);
    const result = await toggleEventReminder(event, NOW);

    expect(result).toMatchObject({ ok: true, value: { status: 'cancelled' } });
    expect(cancelMock).toHaveBeenCalledWith('notif-1');
    expect(useReminderStore.getState().has('evt-1')).toBe(false);
  });

  it('still clears the record when the OS has already dropped the notification', async () => {
    await scheduleEventReminder(event, NOW);
    cancelMock.mockRejectedValueOnce(new Error('unknown identifier'));

    await cancelEventReminder('evt-1');
    expect(useReminderStore.getState().has('evt-1')).toBe(false);
  });
});

describe('syncing against refreshed events', () => {
  const event = makeEvent({ id: 'evt-1', startsAt: '2026-08-20T15:00:00.000Z' });

  it('reschedules when the backend moves an event', async () => {
    await scheduleEventReminder(event, NOW);
    scheduleMock.mockResolvedValue('notif-moved');

    const moved = { ...event, startsAt: '2026-08-21T15:00:00.000Z' };
    await syncReminders([moved], NOW);

    const stored = useReminderStore.getState().get('evt-1');
    expect(stored?.eventStartsAt).toBe('2026-08-21T15:00:00.000Z');
    expect(stored?.fireAt).toBe('2026-08-21T14:30:00.000Z');
  });

  it('cancels when the backend cancels the event', async () => {
    await scheduleEventReminder(event, NOW);
    await syncReminders([{ ...event, cancelled: true }], NOW);
    expect(useReminderStore.getState().has('evt-1')).toBe(false);
  });

  it('cancels when the event disappears entirely', async () => {
    await scheduleEventReminder(event, NOW);
    await syncReminders([], NOW);
    expect(useReminderStore.getState().has('evt-1')).toBe(false);
  });

  it('leaves an unchanged event alone', async () => {
    await scheduleEventReminder(event, NOW);
    scheduleMock.mockClear();

    await syncReminders([event], NOW);
    expect(scheduleMock).not.toHaveBeenCalled();
    expect(useReminderStore.getState().has('evt-1')).toBe(true);
  });
});
