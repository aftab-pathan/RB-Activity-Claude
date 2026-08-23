import {
  announcementRowToDto,
  bookRowToDto,
  eventRowToDto,
  kalamRowToDto,
  shijraRowToDto,
} from '@/data/sources/supabase/rows';
import { toAnnouncement, toBook, toEvent, toKalam, toShijra } from '@/data/sources/http/mappers';

/**
 * `rows.ts` re-nests a Supabase query result into the exact DTO shape
 * `HttpDataSource`'s mappers already expect, so a Supabase row and a REST response
 * for the same content must map to the same domain object.
 */
describe('Supabase row -> DTO', () => {
  it('nests a flat event row into the DTO shape, including a blank speaker/links', () => {
    const dto = eventRowToDto({
      id: 'evt-1',
      title: 'Halqa Sharif',
      category: 'halqa',
      starts_at: '2026-08-20T15:00:00.000Z',
      ends_at: null,
      description: null,
      cover_image_url: null,
      cancelled: null,
      highlighted: null,
      hide_cover_on_card: null,
      venue_name: 'Masjid-e-Rabbani',
      venue_city: 'Surat',
      venue_maps_url: null,
      speaker_details: null,
      youtube_link: null,
      web_link: null,
      download_link: null,
    });

    const event = toEvent(dto);
    expect(event).toMatchObject({
      id: 'evt-1',
      category: 'halqa',
      venue: { name: 'Masjid-e-Rabbani', city: 'Surat' },
      links: [],
    });
    expect(event.speakerDetails).toBeUndefined();
  });

  it('carries speaker_details and the flat link columns through unchanged', () => {
    const dto = eventRowToDto({
      id: 'evt-2',
      title: 'Mehfil-e-Naat',
      category: 'mehfil',
      starts_at: '2026-08-20T15:00:00.000Z',
      ends_at: null,
      description: null,
      cover_image_url: null,
      cancelled: null,
      highlighted: true,
      hide_cover_on_card: true,
      venue_name: 'Rabbani Markaz',
      venue_city: 'Ahmedabad',
      venue_maps_url: null,
      speaker_details: 'Qari Ilyas Rabbani — Muqarrir',
      youtube_link: 'https://youtube.example',
      web_link: null,
      download_link: null,
    });
    const event = toEvent(dto);

    expect(event.speakerDetails).toBe('Qari Ilyas Rabbani — Muqarrir');
    expect(event.links).toEqual([
      { label: 'Watch on YouTube', url: 'https://youtube.example', kind: 'youtube' },
    ]);
    expect(event.highlighted).toBe(true);
    expect(event.hideCoverOnCard).toBe(true);
  });

  it('nests kalam_renditions into the DTO shape', () => {
    const dto = kalamRowToDto({
      id: 'klm-1',
      title: 'Ya Nabi Salam Alaika',
      author: 'Imam al-Busiri',
      tags: ['salaam'],
      renditions: [
        {
          language: 'ur-Latn',
          lyrics: 'Ya Nabi salam alaika',
          pdf_url: null,
          updated_at: '2026-08-19T11:15:22.757976Z',
        },
      ],
    });
    const kalam = toKalam(dto);

    expect(kalam.renditions).toHaveLength(1);
    expect(kalam.renditions[0]).toMatchObject({
      language: 'ur-Latn',
      lyrics: 'Ya Nabi salam alaika',
      revision: '2026-08-19T11:15:22.757976Z',
    });
  });

  it('defaults renditions to an empty list rather than throwing when null', () => {
    const dto = kalamRowToDto({
      id: 'klm-2',
      title: 'Untitled',
      author: null,
      tags: null,
      renditions: null,
    });

    expect(toKalam(dto).renditions).toEqual([]);
  });

  it('passes a book row straight through — column names already match the DTO', () => {
    const book = toBook(
      bookRowToDto({
        id: 'bk-1',
        title: 'Fazail-e-Amaal',
        author: 'Shaikh Zakariya',
        category: 'Tasawwuf',
        language: 'Urdu',
        cover_image_url: null,
        spine_label: 'Fazail',
        download_url: 'https://drive.example/fazail',
        size_label: 'PDF · 12 MB',
        pdf_url: 'https://drive.example/fazail.pdf',
        updated_at: '2026-08-19T11:15:39.19299Z',
      }),
    );

    expect(book).toMatchObject({
      id: 'bk-1',
      category: 'Tasawwuf',
      downloadUrl: 'https://drive.example/fazail',
      pdfSource: { kind: 'remote', url: 'https://drive.example/fazail.pdf' },
      revision: '2026-08-19T11:15:39.19299Z',
    });
  });

  it('passes a shijra document row straight through — column names already match the DTO', () => {
    const document = toShijra(
      shijraRowToDto({
        id: 'shj-en',
        language: 'en',
        title: 'The Silsila Chain',
        description: null,
        page_count: 4,
        pdf_url: 'https://storage.example/shijra/shj-en.pdf',
        revision: '2026 edition',
      }),
    );

    expect(document).toMatchObject({
      id: 'shj-en',
      language: 'en',
      title: 'The Silsila Chain',
      pageCount: 4,
      source: { kind: 'remote', url: 'https://storage.example/shijra/shj-en.pdf' },
      revision: '2026 edition',
    });
  });

  it('drops a shijra row with an unrecognised language rather than throwing', () => {
    const document = toShijra(
      shijraRowToDto({
        id: 'shj-xx',
        language: 'xx',
        title: 'Unknown script',
        description: null,
        page_count: null,
        pdf_url: 'https://storage.example/shijra/shj-xx.pdf',
        revision: null,
      }),
    );

    expect(document).toBeNull();
  });

  it('rebuilds the announcement link object from flat link_label/link_url columns', () => {
    const withLink = toAnnouncement(
      announcementRowToDto({
        id: 'ann-1',
        kind: 'important',
        title: 'New schedule',
        summary: null,
        body: 'Body text',
        published_at: '2026-08-17T04:30:00.000Z',
        image_url: null,
        link_label: 'View schedule',
        link_url: 'https://example.org/schedule',
        related_event_id: 'evt-1',
      }),
    );
    expect(withLink.link).toEqual({ label: 'View schedule', url: 'https://example.org/schedule' });

    const withoutLink = toAnnouncement(
      announcementRowToDto({
        id: 'ann-2',
        kind: 'notice',
        title: 'Notice',
        summary: null,
        body: 'Body text',
        published_at: '2026-08-17T04:30:00.000Z',
        image_url: null,
        link_label: null,
        link_url: null,
        related_event_id: null,
      }),
    );
    expect(withoutLink.link).toBeUndefined();
  });
});
