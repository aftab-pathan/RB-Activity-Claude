/**
 * Announcements published by the markaz. The body is plain text with blank-line
 * paragraph breaks so it renders identically on both platforms without a
 * Markdown or HTML dependency (and without an injection surface).
 */
import type { MediaSource } from './media';

export type AnnouncementKind = 'important' | 'event' | 'notice';

export const ANNOUNCEMENT_KIND_LABELS: Readonly<Record<AnnouncementKind, string>> = {
  important: 'Important notice',
  event: 'Event',
  notice: 'Notice',
};

export type Announcement = {
  readonly id: string;
  readonly kind: AnnouncementKind;
  readonly title: string;
  /** One-line teaser used in the list and the home banner. */
  readonly summary: string;
  readonly body: string;
  readonly publishedAt: string;
  readonly image?: MediaSource;
  readonly link?: { readonly label: string; readonly url: string };
  /** Lets an announcement deep-link to the event it is about. */
  readonly relatedEventId?: string;
};

export function sortAnnouncements(items: readonly Announcement[]): Announcement[] {
  return [...items].sort(
    (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime(),
  );
}

export function announcementParagraphs(body: string): string[] {
  return body
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
}
