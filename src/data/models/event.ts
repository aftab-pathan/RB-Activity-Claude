/**
 * Events are the heart of the app: Halqa Sharif, mehfil, bayan and other programs.
 *
 * There is a single Rabbani Activities platform — events carry a place, but they
 * are never scoped to a "community". Every user sees every event. `venue.city` is
 * modelled explicitly so a location filter can be added later without a migration.
 */

import type { MediaSource } from './media';

export type EventCategory = 'halqa' | 'mehfil' | 'bayan' | 'program' | 'urs' | 'other';

export const EVENT_CATEGORY_LABELS: Readonly<Record<EventCategory, string>> = {
  halqa: 'Halqa Sharif',
  mehfil: 'Mehfil',
  bayan: 'Bayan',
  program: 'Program',
  urs: 'Urs Mubarak',
  other: 'Program',
};

export type EventStatus = 'upcoming' | 'past';

export type Venue = {
  readonly name: string;
  readonly city: string;
  /** Optional deep link into a maps app; falls back to a query on name + city. */
  readonly mapsUrl?: string;
};

export type ExternalLink = {
  readonly label: string;
  readonly url: string;
  readonly kind: 'youtube' | 'maps' | 'web' | 'download';
};

export type RabbaniEvent = {
  readonly id: string;
  readonly title: string;
  readonly category: EventCategory;
  /**
   * Free-text speaker/muqarrir details (e.g. "Maulana Abdul Qadir — Muqarrir").
   * Speakers were dropped as a fixed, reusable entity — this is just a text field
   * on the event, filled in (or left blank) per event.
   */
  readonly speakerDetails?: string;
  readonly venue: Venue;
  /** ISO-8601 with offset. Always store an absolute instant, never a wall clock. */
  readonly startsAt: string;
  readonly endsAt?: string;
  readonly description: string;
  readonly cover?: MediaSource;
  readonly links: readonly ExternalLink[];
  /** Server-side cancellation, surfaced in the UI and cancels any local reminder. */
  readonly cancelled?: boolean;
  /**
   * Backend-flagged as a bigger occasion (e.g. Urs Mubarak vs. a weekly Halqa).
   * Styling-only — the card renders distinctly, no "Featured"/"Major" label is
   * added, so it reads as design intent rather than a badge.
   */
  readonly highlighted?: boolean;
  /**
   * Keeps `cover` off the compact list card while still showing it on the
   * event's own details page — for a photo that's only really legible at full
   * size (a scanned notice, a ledger) rather than as a small card thumbnail.
   * Has no effect when there is no `cover` to begin with.
   */
  readonly hideCoverOnCard?: boolean;
};

/** Whether an event's list card should show its cover photo (the details page always does). */
export function showsCoverOnCard(event: RabbaniEvent): boolean {
  return Boolean(event.cover) && !event.hideCoverOnCard;
}

/** Derived, never stored: the clock decides whether an event has happened. */
export function eventStatus(event: RabbaniEvent, now: Date = new Date()): EventStatus {
  const end = event.endsAt ?? event.startsAt;
  return new Date(end).getTime() >= now.getTime() ? 'upcoming' : 'past';
}

export function eventCategoryLabel(category: EventCategory): string {
  return EVENT_CATEGORY_LABELS[category];
}

/** Upcoming events read soonest-first; past events read most-recent-first. */
export function sortEvents(events: readonly RabbaniEvent[], status: EventStatus): RabbaniEvent[] {
  const direction = status === 'upcoming' ? 1 : -1;
  return [...events].sort(
    (a, b) => direction * (new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime()),
  );
}
