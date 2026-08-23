import { type EventStatus, type RabbaniEvent, eventStatus, sortEvents } from '@/data/models';
import type { ContentDataSource } from '@/data/sources/types';

/**
 * Domain logic for events lives here, not in the screens: what counts as "past",
 * how lists are ordered, and how the city list for a future location filter is
 * derived. Screens only ask questions.
 */
export class EventRepository {
  constructor(
    private readonly source: ContentDataSource,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async list(signal?: AbortSignal): Promise<RabbaniEvent[]> {
    return sortEvents(await this.source.listEvents(signal), 'upcoming');
  }

  /**
   * Every user sees every event, wherever it is held — there is no community or
   * location scoping. The split is purely chronological.
   */
  async listByStatus(status: EventStatus, signal?: AbortSignal): Promise<RabbaniEvent[]> {
    const events = await this.source.listEvents(signal);
    const now = this.now();
    return sortEvents(
      events.filter((event) => eventStatus(event, now) === status),
      status,
    );
  }

  getById(id: string, signal?: AbortSignal): Promise<RabbaniEvent> {
    return this.source.getEvent(id, signal);
  }

  /**
   * Distinct cities across all events, ready for the location filter that the
   * design leaves room for at the top of Home. Not surfaced in the UI yet.
   */
  async listCities(signal?: AbortSignal): Promise<string[]> {
    const events = await this.source.listEvents(signal);
    return [...new Set(events.map((event) => event.venue.city))].sort((a, b) => a.localeCompare(b));
  }
}
