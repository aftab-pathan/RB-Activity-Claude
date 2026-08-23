import {
  ContactRepository,
  KalamRepository,
  LibraryRepository,
  ShijraRepository,
} from '@/data/repositories';
import { LocalDataSource } from '@/data/sources/local/localDataSource';
import { eventStatus } from '@/data/models';
import { AppError } from '@/lib/result';

import { FakeDataSource } from './support/fakeDataSource';

const NOW = new Date('2026-08-18T12:00:00.000Z');

describe('LocalDataSource', () => {
  const source = new LocalDataSource({ latencyMs: 0, now: () => NOW });

  it('generates events on both sides of the clock, so both tabs have content', async () => {
    const events = await source.listEvents();
    const statuses = events.map((event) => eventStatus(event, NOW));

    expect(statuses).toContain('upcoming');
    expect(statuses).toContain('past');
  });

  it('spreads events across several cities, since every user sees all of them', async () => {
    const events = await source.listEvents();
    const cities = new Set(events.map((event) => event.venue.city));
    expect(cities.size).toBeGreaterThan(1);
  });

  it('serves kalam with multiple renditions and at least one PDF sheet', async () => {
    const kalam = await source.listKalam();

    expect(kalam.length).toBeGreaterThan(0);
    expect(kalam.every((item) => item.renditions.length > 0)).toBe(true);
    expect(kalam.some((item) => item.renditions.some((r) => r.pdf != null))).toBe(true);
  });

  it('bundles a Shijra document for every supported language', async () => {
    const documents = await source.listShijraDocuments();
    expect(documents.map((document) => document.language).sort()).toEqual(['en', 'gu', 'hi', 'ur']);
    expect(documents.every((document) => document.source.kind === 'bundled')).toBe(true);
  });

  it('rejects an unknown id with a non-retryable not-found error', async () => {
    await expect(source.getEvent('nope')).rejects.toMatchObject({
      kind: 'notFound',
      retryable: false,
    });
    await expect(source.getKalam('nope')).rejects.toBeInstanceOf(AppError);
    await expect(source.getAnnouncement('nope')).rejects.toBeInstanceOf(AppError);
  });

  it('honours cancellation, the way a real network client would', async () => {
    const slow = new LocalDataSource({ latencyMs: 50 });
    const controller = new AbortController();
    const pending = slow.listEvents(controller.signal);
    controller.abort();

    await expect(pending).rejects.toBeInstanceOf(AppError);
  });

  it('can be told to fail, so error and retry states are exercisable', async () => {
    const flaky = new LocalDataSource({ latencyMs: 0, failureRate: 1 });
    await expect(flaky.listBooks()).rejects.toMatchObject({ kind: 'network' });
  });
});

describe('ShijraRepository', () => {
  const source = new LocalDataSource({ latencyMs: 0 });
  const repository = new ShijraRepository(source);

  it('orders languages the way the design lists them', async () => {
    const documents = await repository.list();
    expect(documents.map((document) => document.language)).toEqual(['gu', 'hi', 'ur', 'en']);
  });

  it('resolves a bundled document to a local file URI the viewer can open', async () => {
    const [document] = await repository.list();
    await expect(repository.resolveUri(document!)).resolves.toMatch(/^file:\/\//);
  });

  it('downloads and caches a remote document locally rather than passing the URL through', async () => {
    await expect(
      repository.resolveUri({
        id: 'x',
        language: 'ur',
        title: '',
        description: '',
        pageCount: 1,
        source: { kind: 'remote', url: 'https://cdn.example.org/shijra-ur.pdf' },
      }),
    ).resolves.toMatch(/^file:\/\//);
  });

  it('reports a missing document as not found', async () => {
    await expect(repository.getById('nope')).rejects.toMatchObject({ retryable: false });
  });
});

describe('LibraryRepository', () => {
  const source = new LocalDataSource({ latencyMs: 0 });
  const repository = new LibraryRepository(source);

  it('finds a book by id', async () => {
    const book = await repository.getById('bk-fazail');
    expect(book.title).toBe('Fazail-e-Amaal');
  });

  it('reports a missing book as not found', async () => {
    await expect(repository.getById('nope')).rejects.toMatchObject({ retryable: false });
  });

  it('resolves a book with a bundled PDF to a local file URI', async () => {
    const book = await repository.getById('bk-fazail');
    await expect(repository.resolveUri(book)).resolves.toMatch(/^file:\/\//);
  });

  it('refuses to resolve a URI for a book with no PDF', async () => {
    const books = await repository.list();
    const withoutPdf = books.find((book) => !book.pdfSource);
    expect(withoutPdf).toBeDefined();
    await expect(repository.resolveUri(withoutPdf!)).rejects.toMatchObject({
      kind: 'notFound',
      retryable: false,
    });
  });
});

describe('KalamRepository', () => {
  const source = new LocalDataSource({ latencyMs: 0 });
  const repository = new KalamRepository(source);

  it('resolves a rendition with a bundled PDF to a local file URI', async () => {
    const kalam = await repository.getById('klm-ya-nabi');
    await expect(repository.resolveUri(kalam, 'ur')).resolves.toMatch(/^file:\/\//);
  });

  it('refuses to resolve a language with no PDF', async () => {
    const kalam = await repository.getById('klm-ya-nabi');
    await expect(repository.resolveUri(kalam, 'ur-Latn')).rejects.toMatchObject({
      kind: 'notFound',
      retryable: false,
    });
  });
});

describe('ContactRepository', () => {
  const draft = {
    name: 'Aftab',
    email: 'aftab@example.com',
    subject: 'Event correction',
    message: 'The Halqa Sharif time has changed.',
  };

  it('exposes contact channels without needing a network call', () => {
    const repository = new ContactRepository(new FakeDataSource());
    const channels = repository.listChannels();

    expect(channels.map((channel) => channel.kind)).toEqual(['email', 'phone', 'address']);
    expect(channels[0]?.url).toMatch(/^mailto:/);
    expect(channels[1]?.url).toMatch(/^tel:/);
  });

  it('returns a failure result rather than throwing, so the UI can offer a fallback', async () => {
    const source = new FakeDataSource();
    source.failNext = true;
    const repository = new ContactRepository(source);

    const result = await repository.submit(draft);
    expect(result.ok).toBe(false);
  });

  it('builds a pre-filled mailto so a failed submission is never lost', () => {
    const repository = new ContactRepository(new FakeDataSource());
    const url = repository.buildMailtoUrl(draft);

    expect(url).toContain('subject=Event%20correction');
    expect(decodeURIComponent(url)).toContain('The Halqa Sharif time has changed.');
    expect(decodeURIComponent(url)).toContain('Aftab');
  });

  it('records a successful submission on the data source', async () => {
    const source = new FakeDataSource();
    const repository = new ContactRepository(source);

    const result = await repository.submit(draft);
    expect(result.ok).toBe(true);
    expect(source.submittedMessages).toHaveLength(1);
  });
});
