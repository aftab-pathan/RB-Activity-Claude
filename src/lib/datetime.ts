/**
 * Date formatting.
 *
 * Everything is formatted from an absolute ISO instant in the device's own time
 * zone and locale, using `Intl`. Nothing here parses a wall clock or assumes IST.
 */

/** `undefined` tells `Intl` to use the device's current locale. */
const DEVICE_LOCALE = undefined;

function parse(iso: string): Date | null {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
}

function format(iso: string, options: Intl.DateTimeFormatOptions, fallback = ''): string {
  const date = parse(iso);
  if (!date) return fallback;
  try {
    return new Intl.DateTimeFormat(DEVICE_LOCALE, options).format(date);
  } catch {
    return date.toDateString();
  }
}

/** "18 August 2026" */
export const formatFullDate = (iso: string): string =>
  format(iso, { day: 'numeric', month: 'long', year: 'numeric' });

/** "18 Aug" */
export const formatShortDate = (iso: string): string =>
  format(iso, { day: 'numeric', month: 'short' });

/** "8:30 PM" */
export const formatTime = (iso: string): string =>
  format(iso, { hour: 'numeric', minute: '2-digit' });

/** "18 August 2026 · 8:30 PM" */
export const formatDateTime = (iso: string): string => {
  const date = formatFullDate(iso);
  const time = formatTime(iso);
  return date && time ? `${date} · ${time}` : date || time;
};

/** The day-of-month and short month shown on the calendar chip of an event card. */
export function calendarChip(iso: string): { day: string; month: string } {
  if (!parse(iso)) return { day: '--', month: '' };
  return {
    day: format(iso, { day: 'numeric' }),
    month: format(iso, { month: 'short' }).toUpperCase(),
  };
}

/** "Today", "Yesterday", "2 days ago", then an absolute date beyond a week. */
export function relativeDay(iso: string, now: Date = new Date()): string {
  const date = parse(iso);
  if (!date) return '';

  const startOf = (value: Date): number =>
    new Date(value.getFullYear(), value.getMonth(), value.getDate()).getTime();
  const days = Math.round((startOf(date) - startOf(now)) / 86_400_000);

  if (days === 0) return 'Today';
  if (days === -1) return 'Yesterday';
  if (days === 1) return 'Tomorrow';
  if (days < 0 && days >= -6) return `${Math.abs(days)} days ago`;
  if (days > 0 && days <= 6) return `In ${days} days`;
  return formatFullDate(iso);
}

/** "Today, 8:00 PM" — used by the notification inbox. */
export const formatRelativeDateTime = (iso: string, now: Date = new Date()): string => {
  const day = relativeDay(iso, now);
  const time = formatTime(iso);
  return day && time ? `${day}, ${time}` : day || time;
};

/** Counts events starting within the next seven days, for the Home subtitle. */
export function countWithinWeek(isoDates: readonly string[], now: Date = new Date()): number {
  const horizon = now.getTime() + 7 * 86_400_000;
  return isoDates.filter((iso) => {
    const date = parse(iso);
    if (!date) return false;
    const time = date.getTime();
    return time >= now.getTime() && time <= horizon;
  }).length;
}

/** Pluralising helper used across list subtitles. */
export function pluralise(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`;
}
