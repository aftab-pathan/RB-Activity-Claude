import { type Announcement, sortAnnouncements } from '@/data/models';
import type { ContentDataSource } from '@/data/sources/types';

export class AnnouncementRepository {
  constructor(private readonly source: ContentDataSource) {}

  async list(signal?: AbortSignal): Promise<Announcement[]> {
    return sortAnnouncements(await this.source.listAnnouncements(signal));
  }

  /** The single announcement promoted on the Home screen banner. */
  async latest(signal?: AbortSignal): Promise<Announcement | null> {
    const items = await this.list(signal);
    return items[0] ?? null;
  }

  getById(id: string, signal?: AbortSignal): Promise<Announcement> {
    return this.source.getAnnouncement(id, signal);
  }
}
