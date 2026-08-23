import {
  AnnouncementRepository,
  EventRepository,
  KalamRepository,
  LibraryRepository,
} from '@/data/repositories';
import { AppError } from '@/lib/result';

import { FakeDataSource, makeEvent } from './support/fakeDataSource';

const NOW = new Date('2026-08-18T12:00:00.000Z');
const clock = (): Date => NOW;

describe('EventRepository', () => {
  const events = [
    makeEvent({ id: 'future-far', startsAt: '2026-08-30T12:00:00.000Z' }),
    makeEvent({
      id: 'future-near',
      startsAt: '2026-08-19T12:00:00.000Z',
      venue: { name: 'Rabbani Markaz', city: 'Ahmedabad' },
    }),
    makeEvent({ id: 'past', startsAt: '2026-08-10T12:00:00.000Z' }),
  ];

  it('splits upcoming from past against the injected clock', async () => {
    const repository = new EventRepository(new FakeDataSource({ events }), clock);

    expect((await repository.listByStatus('upcoming')).map((event) => event.id)).toEqual([
      'future-near',
      'future-far',
    ]);
    expect((await repository.listByStatus('past')).map((event) => event.id)).toEqual(['past']);
  });

  it('lists every event regardless of city — there is no community scoping', async () => {
    const repository = new EventRepository(new FakeDataSource({ events }), clock);
    const cities = (await repository.list()).map((event) => event.venue.city);
    expect(new Set(cities)).toEqual(new Set(['Surat', 'Ahmedabad']));
  });

  it('exposes distinct cities for the future location filter', async () => {
    const repository = new EventRepository(new FakeDataSource({ events }), clock);
    expect(await repository.listCities()).toEqual(['Ahmedabad', 'Surat']);
  });

  it('rejects with a non-retryable error for an unknown id', async () => {
    const repository = new EventRepository(new FakeDataSource({ events }), clock);
    await expect(repository.getById('nope')).rejects.toBeInstanceOf(AppError);
    await expect(repository.getById('nope')).rejects.toMatchObject({ retryable: false });
  });

  it('propagates transport failures so the UI can show a retry', async () => {
    const source = new FakeDataSource({ events });
    source.failNext = true;
    const repository = new EventRepository(source, clock);
    await expect(repository.list()).rejects.toMatchObject({ kind: 'network' });
  });
});

describe('KalamRepository', () => {
  const kalam = [
    { id: 'b', title: 'Balaghal Ula', author: 'Shaikh Saadi', renditions: [] },
    { id: 'a', title: 'Ya Nabi', author: 'Imam al-Busiri', renditions: [] },
  ];

  it('sorts alphabetically when no explicit order is given', async () => {
    const repository = new KalamRepository(new FakeDataSource({ kalam }));
    expect((await repository.list()).map((item) => item.id)).toEqual(['b', 'a']);
  });

  it('filters by title or author', async () => {
    const repository = new KalamRepository(new FakeDataSource({ kalam }));
    expect((await repository.search('busiri')).map((item) => item.id)).toEqual(['a']);
    expect(await repository.search('  ')).toHaveLength(2);
  });
});

describe('LibraryRepository', () => {
  const books = [
    {
      id: '1',
      title: 'Fazail-e-Amaal',
      author: 'Shaikh Zakariya',
      category: 'Tasawwuf' as const,
      language: 'Urdu',
      spineLabel: 'Fazail',
      downloadUrl: 'https://x',
    },
    {
      id: '2',
      title: 'Anwar-e-Silsila',
      author: 'Maulana Abdul Qadir',
      category: 'History' as const,
      language: 'Urdu',
      spineLabel: 'Anwar',
      downloadUrl: 'https://x',
    },
  ];

  it('combines the category filter and the text query', async () => {
    const repository = new LibraryRepository(new FakeDataSource({ books }));
    expect(await repository.search({ category: 'All' })).toHaveLength(2);
    expect((await repository.search({ category: 'History' })).map((b) => b.id)).toEqual(['2']);
    expect(await repository.search({ category: 'History', query: 'fazail' })).toHaveLength(0);
  });

  it('reports only the categories that have books', async () => {
    const repository = new LibraryRepository(new FakeDataSource({ books }));
    expect((await repository.listCategories()).sort()).toEqual(['History', 'Tasawwuf']);
  });

  it('lists alphabetically by title, ascending, regardless of source order', async () => {
    const repository = new LibraryRepository(new FakeDataSource({ books }));
    // Source order is Fazail-e-Amaal (1) then Anwar-e-Silsila (2); ascending title
    // order puts Anwar- before Fazail-.
    expect((await repository.list()).map((b) => b.id)).toEqual(['2', '1']);
  });
});

describe('AnnouncementRepository', () => {
  const announcements = [
    {
      id: 'old',
      kind: 'notice' as const,
      title: 'Old',
      summary: '',
      body: '',
      publishedAt: '2026-08-01T00:00:00.000Z',
    },
    {
      id: 'new',
      kind: 'important' as const,
      title: 'New',
      summary: '',
      body: '',
      publishedAt: '2026-08-16T00:00:00.000Z',
    },
  ];

  it('promotes the newest announcement to the home banner', async () => {
    const repository = new AnnouncementRepository(new FakeDataSource({ announcements }));
    expect((await repository.latest())?.id).toBe('new');
  });

  it('returns null rather than throwing when there are none', async () => {
    const repository = new AnnouncementRepository(new FakeDataSource({ announcements: [] }));
    expect(await repository.latest()).toBeNull();
  });
});
