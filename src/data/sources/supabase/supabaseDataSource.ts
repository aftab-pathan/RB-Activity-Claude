import type { PostgrestError, SupabaseClient } from '@supabase/supabase-js';

import type {
  Announcement,
  Book,
  ContactMessage,
  Kalam,
  RabbaniEvent,
  ShijraDocument,
} from '@/data/models';
import type { ContentDataSource, ContentVersions } from '@/data/sources/types';
import { toAnnouncement, toBook, toEvent, toKalam, toShijra } from '@/data/sources/http/mappers';
import { AppError } from '@/lib/result';
import type { NotificationPreferences } from '@/store/settingsStore';

import { getSupabaseClient } from './supabaseClient';
import {
  announcementRowToDto,
  bookRowToDto,
  eventRowToDto,
  kalamRowToDto,
  shijraRowToDto,
  type AnnouncementRow,
  type BookRow,
  type EventRow,
  type KalamRow,
  type ShijraRow,
} from './rows';

const EVENT_SELECT = `
  id, title, category, starts_at, ends_at, description, cover_image_url, cancelled, highlighted,
  hide_cover_on_card, venue_name, venue_city, venue_maps_url, speaker_details, youtube_link,
  web_link, download_link
`;

const KALAM_SELECT = `
  id, title, author, tags,
  renditions:kalam_renditions ( language, lyrics, pdf_url, updated_at )
`;

const SHIJRA_SELECT = 'id, language, title, description, page_count, pdf_url, revision';

/**
 * Supabase implementation of `ContentDataSource`.
 *
 * Reuses the exact DTO types and mappers `HttpDataSource` uses (`src/data/sources/http/`)
 * — only `src/data/sources/supabase/rows.ts` differs, re-nesting a Postgres row into
 * the same DTO shape a REST response would already have. One malformed or partial
 * row degrades the same way a malformed REST response does; nothing above this file
 * (repositories, hooks, screens) needs to know which transport is in use.
 */
export class SupabaseDataSource implements ContentDataSource {
  constructor(private readonly client: SupabaseClient) {}

  static create(url: string, anonKey: string): SupabaseDataSource {
    return new SupabaseDataSource(getSupabaseClient(url, anonKey));
  }

  async listEvents(signal?: AbortSignal): Promise<RabbaniEvent[]> {
    let query = this.client.from('events').select(EVENT_SELECT).order('starts_at', {
      ascending: true,
    });
    if (signal) query = query.abortSignal(signal);
    const { data, error } = await query;
    if (error) throw SupabaseDataSource.toAppError(error);
    return ((data ?? []) as unknown as EventRow[]).map((row) => toEvent(eventRowToDto(row)));
  }

  async getEvent(id: string, signal?: AbortSignal): Promise<RabbaniEvent> {
    let query = this.client.from('events').select(EVENT_SELECT).eq('id', id);
    if (signal) query = query.abortSignal(signal);
    const { data, error } = await query.maybeSingle();
    if (error) throw SupabaseDataSource.toAppError(error);
    if (!data)
      throw new AppError('notFound', 'This program could not be found.', { retryable: false });
    return toEvent(eventRowToDto(data as unknown as EventRow));
  }

  async listKalam(signal?: AbortSignal): Promise<Kalam[]> {
    let query = this.client.from('kalam').select(KALAM_SELECT).order('title');
    if (signal) query = query.abortSignal(signal);
    const { data, error } = await query;
    if (error) throw SupabaseDataSource.toAppError(error);
    return ((data ?? []) as unknown as KalamRow[]).map((row) => toKalam(kalamRowToDto(row)));
  }

  async getKalam(id: string, signal?: AbortSignal): Promise<Kalam> {
    let query = this.client.from('kalam').select(KALAM_SELECT).eq('id', id);
    if (signal) query = query.abortSignal(signal);
    const { data, error } = await query.maybeSingle();
    if (error) throw SupabaseDataSource.toAppError(error);
    if (!data)
      throw new AppError('notFound', 'This kalam could not be found.', { retryable: false });
    return toKalam(kalamRowToDto(data as unknown as KalamRow));
  }

  async listShijraDocuments(signal?: AbortSignal): Promise<ShijraDocument[]> {
    let query = this.client.from('shijra_documents').select(SHIJRA_SELECT).order('language');
    if (signal) query = query.abortSignal(signal);
    const { data, error } = await query;
    if (error) throw SupabaseDataSource.toAppError(error);
    return ((data ?? []) as unknown as ShijraRow[])
      .map((row) => toShijra(shijraRowToDto(row)))
      .filter((document): document is ShijraDocument => document !== null);
  }

  async listBooks(signal?: AbortSignal): Promise<Book[]> {
    let query = this.client.from('books').select('*');
    if (signal) query = query.abortSignal(signal);
    const { data, error } = await query;
    if (error) throw SupabaseDataSource.toAppError(error);
    return ((data ?? []) as unknown as BookRow[]).map((row) => toBook(bookRowToDto(row)));
  }

  async listAnnouncements(signal?: AbortSignal): Promise<Announcement[]> {
    let query = this.client
      .from('announcements')
      .select('*')
      .order('published_at', { ascending: false });
    if (signal) query = query.abortSignal(signal);
    const { data, error } = await query;
    if (error) throw SupabaseDataSource.toAppError(error);
    return ((data ?? []) as unknown as AnnouncementRow[]).map((row) =>
      toAnnouncement(announcementRowToDto(row)),
    );
  }

  async getAnnouncement(id: string, signal?: AbortSignal): Promise<Announcement> {
    let query = this.client.from('announcements').select('*').eq('id', id);
    if (signal) query = query.abortSignal(signal);
    const { data, error } = await query.maybeSingle();
    if (error) throw SupabaseDataSource.toAppError(error);
    if (!data) {
      throw new AppError('notFound', 'This announcement could not be found.', { retryable: false });
    }
    return toAnnouncement(announcementRowToDto(data as unknown as AnnouncementRow));
  }

  async submitContactMessage(message: ContactMessage, signal?: AbortSignal): Promise<void> {
    let query = this.client.from('contact_messages').insert({
      name: message.name,
      email: message.email,
      subject: message.subject,
      message: message.message,
    });
    if (signal) query = query.abortSignal(signal);
    const { error } = await query;
    if (error) throw SupabaseDataSource.toAppError(error);
  }

  async getContentVersions(signal?: AbortSignal): Promise<ContentVersions> {
    let query = this.client.from('content_versions').select('content_type, version');
    if (signal) query = query.abortSignal(signal);
    const { data, error } = await query;
    if (error) throw SupabaseDataSource.toAppError(error);

    const versions: ContentVersions = {};
    for (const row of (data ?? []) as { content_type: string; version: string | null }[]) {
      if (row.version) (versions as Record<string, string>)[row.content_type] = row.version;
    }
    return versions;
  }

  async registerPushToken(
    token: string,
    platform: 'ios' | 'android',
    prefs: NotificationPreferences,
  ): Promise<void> {
    try {
      const { error } = await this.client.from('devices').upsert(
        {
          token,
          platform,
          notify_event_reminders: prefs.eventReminders,
          notify_announcements: prefs.announcements,
          notify_kalam_updates: prefs.kalamUpdates,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'token' },
      );
      if (error) throw error;
    } catch (error) {
      // Registration failing must never block the app; reminders still work locally.
      console.warn(
        '[push] token registration failed',
        SupabaseDataSource.toAppError(error).message,
      );
    }
  }

  private static toAppError(error: PostgrestError | unknown): AppError {
    const postgrest = error as Partial<PostgrestError>;
    if (postgrest?.code === 'PGRST116') {
      return new AppError('notFound', 'That content is no longer available.', { retryable: false });
    }
    if (postgrest?.message) {
      return new AppError('server', 'The server is having trouble. Please try again shortly.', {
        cause: error,
      });
    }
    return AppError.from(error, 'Could not reach the server. Please check your connection.');
  }
}
