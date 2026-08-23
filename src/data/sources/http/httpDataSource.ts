import type {
  Announcement,
  Book,
  ContactMessage,
  Kalam,
  RabbaniEvent,
  ShijraDocument,
} from '@/data/models';
import type { ContentDataSource } from '@/data/sources/types';
import { AppError } from '@/lib/result';
import type { NotificationPreferences } from '@/store/settingsStore';

import { ApiClient } from './apiClient';
import type {
  AnnouncementDto,
  BookDto,
  EventDto,
  ItemResponse,
  KalamDto,
  ListResponse,
  ShijraDto,
} from './dto';
import { toAnnouncement, toBook, toEvent, toKalam, toShijra } from './mappers';

/**
 * REST implementation of `ContentDataSource`.
 *
 * This is the integration point for the future backend: point
 * `EXPO_PUBLIC_API_BASE_URL` at the API, set `EXPO_PUBLIC_DATA_SOURCE=http`, and
 * every screen switches over with no other change. The endpoint paths below are the
 * contract the backend needs to satisfy.
 */
export class HttpDataSource implements ContentDataSource {
  constructor(private readonly client: ApiClient) {}

  static create(baseUrl: string): HttpDataSource {
    return new HttpDataSource(new ApiClient({ baseUrl }));
  }

  async listEvents(signal?: AbortSignal): Promise<RabbaniEvent[]> {
    const response = await this.client.request<ListResponse<EventDto>>('/events', { signal });
    return response.data.map(toEvent);
  }

  async getEvent(id: string, signal?: AbortSignal): Promise<RabbaniEvent> {
    const response = await this.client.request<ItemResponse<EventDto>>(
      `/events/${encodeURIComponent(id)}`,
      { signal },
    );
    return toEvent(response.data);
  }

  async listKalam(signal?: AbortSignal): Promise<Kalam[]> {
    const response = await this.client.request<ListResponse<KalamDto>>('/kalam', { signal });
    return response.data.map(toKalam);
  }

  async getKalam(id: string, signal?: AbortSignal): Promise<Kalam> {
    const response = await this.client.request<ItemResponse<KalamDto>>(
      `/kalam/${encodeURIComponent(id)}`,
      { signal },
    );
    return toKalam(response.data);
  }

  async listShijraDocuments(signal?: AbortSignal): Promise<ShijraDocument[]> {
    const response = await this.client.request<ListResponse<ShijraDto>>('/shijra', { signal });
    return response.data
      .map(toShijra)
      .filter((document): document is ShijraDocument => document !== null);
  }

  async listBooks(signal?: AbortSignal): Promise<Book[]> {
    const response = await this.client.request<ListResponse<BookDto>>('/books', { signal });
    return response.data.map(toBook);
  }

  async listAnnouncements(signal?: AbortSignal): Promise<Announcement[]> {
    const response = await this.client.request<ListResponse<AnnouncementDto>>('/announcements', {
      signal,
    });
    return response.data.map(toAnnouncement);
  }

  async getAnnouncement(id: string, signal?: AbortSignal): Promise<Announcement> {
    const response = await this.client.request<ItemResponse<AnnouncementDto>>(
      `/announcements/${encodeURIComponent(id)}`,
      { signal },
    );
    return toAnnouncement(response.data);
  }

  async submitContactMessage(message: ContactMessage, signal?: AbortSignal): Promise<void> {
    await this.client.request<void>('/contact-messages', {
      method: 'POST',
      body: {
        name: message.name,
        email: message.email,
        subject: message.subject,
        message: message.message,
      },
      signal,
    });
  }

  async registerPushToken(
    token: string,
    platform: 'ios' | 'android',
    prefs: NotificationPreferences,
  ): Promise<void> {
    try {
      await this.client.request<void>('/devices', {
        method: 'POST',
        body: { token, platform, ...prefs },
      });
    } catch (error) {
      // Registration failing must never block the app; reminders still work locally.
      console.warn('[push] token registration failed', AppError.from(error).message);
    }
  }
}
