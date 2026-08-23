import { calendarChip, countWithinWeek, pluralise, relativeDay } from '@/lib/datetime';

const NOW = new Date('2026-08-18T12:00:00.000Z');

describe('date formatting', () => {
  it('produces the day and short month for the card chip', () => {
    const chip = calendarChip('2026-08-18T15:00:00.000Z');
    expect(chip.day).toBe('18');
    expect(chip.month).toBe('AUG');
  });

  it('degrades gracefully on an unparseable value', () => {
    expect(calendarChip('not-a-date')).toEqual({ day: '--', month: '' });
    expect(relativeDay('not-a-date')).toBe('');
  });

  it('describes nearby days in words and distant ones as dates', () => {
    // Fixtures sit exactly on 24h multiples of NOW's clock time, so the local
    // calendar-day difference relativeDay() computes is the same in every
    // device time zone — unlike an arbitrary offset (e.g. +8h), which can
    // cross a local midnight boundary and land on the wrong day (this broke
    // in Asia/Calcutta, UTC+5:30).
    expect(relativeDay('2026-08-18T12:00:00.000Z', NOW)).toBe('Today');
    expect(relativeDay('2026-08-17T12:00:00.000Z', NOW)).toBe('Yesterday');
    expect(relativeDay('2026-08-19T12:00:00.000Z', NOW)).toBe('Tomorrow');
    expect(relativeDay('2026-08-15T12:00:00.000Z', NOW)).toBe('3 days ago');
    expect(relativeDay('2026-09-30T12:00:00.000Z', NOW)).toMatch(/September/);
  });

  it('counts only events inside the next seven days', () => {
    const dates = [
      '2026-08-17T12:00:00.000Z', // yesterday — excluded
      '2026-08-19T12:00:00.000Z',
      '2026-08-24T12:00:00.000Z',
      '2026-08-30T12:00:00.000Z', // beyond the horizon
    ];
    expect(countWithinWeek(dates, NOW)).toBe(2);
  });

  it('pluralises list subtitles', () => {
    expect(pluralise(1, 'program')).toBe('1 program');
    expect(pluralise(3, 'program')).toBe('3 programs');
    expect(pluralise(2, 'kalam', 'kalam')).toBe('2 kalam');
  });
});
