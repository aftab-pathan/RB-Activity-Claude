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

import { BOOKS, KALAM, SHIJRA_DOCUMENTS, buildAnnouncements, buildEvents } from './fixtures';

export type LocalDataSourceOptions = {
  /**
   * Artificial latency in milliseconds. Non-zero by default so the loading states
   * are exercised during development exactly as they will be against a real API.
   */
  latencyMs?: number;
  /** Pinned clock, used by tests. */
  now?: () => Date;
  /**
   * Probability (0–1) that a read fails, for exercising error and retry states.
   * Always 0 in release builds.
   */
  failureRate?: number;
};

const sleep = (ms: number, signal?: AbortSignal): Promise<void> =>
  new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new AppError('unknown', 'Request aborted'));
      return;
    }
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        reject(new AppError('unknown', 'Request aborted'));
      },
      { once: true },
    );
  });

/**
 * Serves the bundled dummy content.
 *
 * It deliberately behaves like a network client — asynchronous, cancellable, able
 * to fail — so that the UI is written against realistic conditions from day one and
 * swapping in `HttpDataSource` changes nothing above this layer.
 */
export class LocalDataSource implements ContentDataSource {
  private readonly latencyMs: number;
  private readonly now: () => Date;
  private readonly failureRate: number;

  constructor(options: LocalDataSourceOptions = {}) {
    this.latencyMs = options.latencyMs ?? 350;
    this.now = options.now ?? (() => new Date());
    this.failureRate = options.failureRate ?? 0;
  }

  private async read<T>(produce: () => T, signal?: AbortSignal): Promise<T> {
    await sleep(this.latencyMs, signal);
    if (this.failureRate > 0 && Math.random() < this.failureRate) {
      throw new AppError('network', 'Could not reach the server. Please try again.');
    }
    return produce();
  }

  private static require<T>(value: T | undefined, what: string): T {
    if (value === undefined) {
      throw new AppError('notFound', `${what} could not be found.`, { retryable: false });
    }
    return value;
  }

  listEvents(signal?: AbortSignal): Promise<RabbaniEvent[]> {
    return this.read(() => buildEvents(this.now()), signal);
  }

  async getEvent(id: string, signal?: AbortSignal): Promise<RabbaniEvent> {
    const events = await this.listEvents(signal);
    return LocalDataSource.require(
      events.find((event) => event.id === id),
      'This program',
    );
  }

  listKalam(signal?: AbortSignal): Promise<Kalam[]> {
    return this.read(() => [...KALAM], signal);
  }

  async getKalam(id: string, signal?: AbortSignal): Promise<Kalam> {
    const items = await this.listKalam(signal);
    return LocalDataSource.require(
      items.find((kalam) => kalam.id === id),
      'This kalam',
    );
  }

  listShijraDocuments(signal?: AbortSignal): Promise<ShijraDocument[]> {
    return this.read(() => [...SHIJRA_DOCUMENTS], signal);
  }

  listBooks(signal?: AbortSignal): Promise<Book[]> {
    return this.read(() => [...BOOKS], signal);
  }

  listAnnouncements(signal?: AbortSignal): Promise<Announcement[]> {
    return this.read(() => buildAnnouncements(this.now()), signal);
  }

  async getAnnouncement(id: string, signal?: AbortSignal): Promise<Announcement> {
    const items = await this.listAnnouncements(signal);
    return LocalDataSource.require(
      items.find((announcement) => announcement.id === id),
      'This announcement',
    );
  }

  async submitContactMessage(_message: ContactMessage, signal?: AbortSignal): Promise<void> {
    await sleep(this.latencyMs, signal);
    // No backend yet. The Contact screen falls back to the user's mail client, so
    // the message is never silently dropped.
  }

  async registerPushToken(): Promise<void> {
    // No-op: the local source has no backend to register a device with.
  }
}
