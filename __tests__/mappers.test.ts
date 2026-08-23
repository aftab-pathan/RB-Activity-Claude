import { toAnnouncement, toBook, toEvent, toKalam, toShijra } from '@/data/sources/http/mappers';

/**
 * The mappers are the app's defence against a backend that ships partial records.
 * One malformed row must degrade to a sensible default, never blank a screen.
 */
describe('DTO mapping', () => {
  it('fills in defaults for every optional event field', () => {
    const event = toEvent({
      id: 'e1',
      title: 'Halqa Sharif',
      venue: { name: 'Masjid-e-Rabbani', city: 'Surat' },
      starts_at: '2026-08-20T15:00:00.000Z',
    });

    expect(event).toMatchObject({
      id: 'e1',
      category: 'other',
      description: '',
      links: [],
    });
    expect(event.speakerDetails).toBeUndefined();
    expect(event.endsAt).toBeUndefined();
  });

  it('normalises category names and unknown link kinds', () => {
    const event = toEvent({
      id: 'e2',
      title: 'Urs',
      category: 'Urs Mubarak',
      venue: { name: 'Dargah', city: 'Bharuch' },
      starts_at: '2026-08-20T15:00:00.000Z',
      links: [{ label: 'Register', url: 'https://x', kind: 'signup' }],
    });

    expect(event.category).toBe('urs');
    expect(event.links[0]?.kind).toBe('web');
  });

  it('drops kalam renditions in languages the app cannot render', () => {
    const kalam = toKalam({
      id: 'k1',
      title: 'Ya Nabi',
      renditions: [
        { language: 'ur', lyrics: 'یا نبی' },
        { language: 'fr', lyrics: 'Ô Prophète' },
      ],
    });

    expect(kalam.renditions.map((rendition) => rendition.language)).toEqual(['ur']);
    expect(kalam.author).toBe('Traditional');
  });

  it('drops shijra documents in unknown languages rather than crashing', () => {
    expect(toShijra({ id: 's', language: 'fr', title: 'x', pdf_url: 'https://x' })).toBeNull();
    expect(toShijra({ id: 's', language: 'gu', title: 'x', pdf_url: 'https://x' })).toMatchObject({
      language: 'gu',
      source: { kind: 'remote', url: 'https://x' },
    });
  });

  it('derives a book spine label when the backend omits one', () => {
    expect(
      toBook({ id: 'b', title: 'Malfuzat-e-Rabbani', download_url: 'https://x' }).spineLabel,
    ).toBe('Malfuzat');
  });

  it('leaves a book with no download link (and no PDF) with neither action rather than a broken one', () => {
    const book = toBook({ id: 'b', title: 'In Progress' });
    expect(book.downloadUrl).toBeUndefined();
    expect(book.pdfSource).toBeUndefined();
  });

  it('derives an announcement summary from the first line of the body', () => {
    expect(
      toAnnouncement({
        id: 'a',
        title: 'Notice',
        body: 'The schedule has moved.\n\nDetails follow.',
        published_at: '2026-08-16T00:00:00.000Z',
      }).summary,
    ).toBe('The schedule has moved.');
  });
});
