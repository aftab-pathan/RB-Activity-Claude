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

/**
 * An in-memory `ContentDataSource` for tests.
 *
 * Its existence is the point of the data-source interface: repositories, hooks and
 * screens can all be tested without touching the bundled fixtures or a network.
 */
export class FakeDataSource implements ContentDataSource {
  submittedMessages: ContactMessage[] = [];
  registeredTokens: { token: string; platform: string }[] = [];
  failNext = false;

  constructor(
    private readonly seed: {
      events?: RabbaniEvent[];
      kalam?: Kalam[];
      shijra?: ShijraDocument[];
      books?: Book[];
      announcements?: Announcement[];
    } = {},
  ) {}

  private guard<T>(value: T): Promise<T> {
    if (this.failNext) {
      this.failNext = false;
      return Promise.reject(new AppError('network', 'boom'));
    }
    return Promise.resolve(value);
  }

  listEvents(): Promise<RabbaniEvent[]> {
    return this.guard(this.seed.events ?? []);
  }

  async getEvent(id: string): Promise<RabbaniEvent> {
    const found = (await this.listEvents()).find((event) => event.id === id);
    if (!found) throw new AppError('notFound', 'missing', { retryable: false });
    return found;
  }

  listKalam(): Promise<Kalam[]> {
    return this.guard(this.seed.kalam ?? []);
  }

  async getKalam(id: string): Promise<Kalam> {
    const found = (await this.listKalam()).find((kalam) => kalam.id === id);
    if (!found) throw new AppError('notFound', 'missing', { retryable: false });
    return found;
  }

  listShijraDocuments(): Promise<ShijraDocument[]> {
    return this.guard(this.seed.shijra ?? []);
  }

  listBooks(): Promise<Book[]> {
    return this.guard(this.seed.books ?? []);
  }

  listAnnouncements(): Promise<Announcement[]> {
    return this.guard(this.seed.announcements ?? []);
  }

  async getAnnouncement(id: string): Promise<Announcement> {
    const found = (await this.listAnnouncements()).find((item) => item.id === id);
    if (!found) throw new AppError('notFound', 'missing', { retryable: false });
    return found;
  }

  async submitContactMessage(message: ContactMessage): Promise<void> {
    if (this.failNext) {
      this.failNext = false;
      throw new AppError('network', 'boom');
    }
    this.submittedMessages.push(message);
  }

  async registerPushToken(token: string, platform: 'ios' | 'android'): Promise<void> {
    this.registeredTokens.push({ token, platform });
  }
}

export function makeEvent(overrides: Partial<RabbaniEvent> & { id: string }): RabbaniEvent {
  return {
    title: 'Halqa Sharif',
    category: 'halqa',
    speakerDetails: 'Maulana Abdul Qadir — Muqarrir',
    venue: { name: 'Masjid-e-Rabbani', city: 'Surat' },
    startsAt: new Date('2026-08-20T15:00:00.000Z').toISOString(),
    description: '',
    links: [],
    ...overrides,
  };
}
