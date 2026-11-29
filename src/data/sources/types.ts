import type {
  Announcement,
  Book,
  ContactMessage,
  Kalam,
  RabbaniEvent,
  ShijraDocument,
} from '@/data/models';
import type { NotificationPreferences } from '@/store/settingsStore';

/**
 * One version stamp per content type — the latest change timestamp, from the
 * backend's `content_versions` view. Used only to detect that *something*
 * changed; comparing to a previously-seen value is enough, the value itself is
 * never shown to the user. See `useContentVersionSync`.
 */
export type ContentVersions = Partial<
  Record<'events' | 'kalam' | 'books' | 'announcements' | 'shijra', string>
>;

/**
 * The seam between the app and wherever content actually lives.
 *
 * Two implementations ship: `LocalDataSource` (bundled dummy content, used until
 * the backend exists) and `HttpDataSource` (a REST client). The repositories, the
 * hooks and every screen above them are written against this interface only, so
 * moving to a real backend is a one-line change in `src/data/container.ts`.
 *
 * Contract:
 *  - Reads reject with an `AppError` on failure; they never resolve to null.
 *  - `get*` rejects with `AppError('notFound')` when the id does not exist.
 *  - Implementations are stateless and safe to call concurrently.
 */
export interface ContentDataSource {
  listEvents(signal?: AbortSignal): Promise<RabbaniEvent[]>;
  getEvent(id: string, signal?: AbortSignal): Promise<RabbaniEvent>;

  listKalam(signal?: AbortSignal): Promise<Kalam[]>;
  getKalam(id: string, signal?: AbortSignal): Promise<Kalam>;

  listShijraDocuments(signal?: AbortSignal): Promise<ShijraDocument[]>;

  listBooks(signal?: AbortSignal): Promise<Book[]>;

  listAnnouncements(signal?: AbortSignal): Promise<Announcement[]>;
  getAnnouncement(id: string, signal?: AbortSignal): Promise<Announcement>;

  /** Delivers a Contact Us submission. Rejects with an `AppError` on failure. */
  submitContactMessage(message: ContactMessage, signal?: AbortSignal): Promise<void>;

  /**
   * Hands the device's push token to the backend so server-driven reminders and
   * announcements can be delivered, along with the device's current per-category
   * preferences — the backend fan-out filters on these, since devices are
   * anonymous and this is the only place a preference can live. A no-op for the
   * local source.
   */
  registerPushToken(
    token: string,
    platform: 'ios' | 'android',
    prefs: NotificationPreferences,
  ): Promise<void>;

  /**
   * Cheap per-content-type "did anything change" signal, polled to invalidate
   * caches proactively instead of waiting out normal background staleness.
   * Optional: omitted by sources whose content never changes underneath the app
   * (`LocalDataSource`) or that don't expose this yet (`HttpDataSource`) — a
   * missing implementation is treated as "nothing to report", not an error.
   */
  getContentVersions?(signal?: AbortSignal): Promise<ContentVersions>;
}
