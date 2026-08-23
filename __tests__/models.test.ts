import {
  announcementParagraphs,
  eventCategoryLabel,
  eventStatus,
  findRendition,
  hasPdfMode,
  hasTextMode,
  isLanguageCode,
  isRtl,
  matchesBookQuery,
  matchesKalamQuery,
  resolveRendition,
  showsCoverOnCard,
  sortAnnouncements,
  sortEvents,
  sortKalam,
  sortLanguages,
  validateContactMessage,
  type Kalam,
} from '@/data/models';
import { clampReaderFontSize, readerFontSizeLabel } from '@/theme/typography';

import { makeEvent } from './support/fakeDataSource';

const NOW = new Date('2026-08-18T12:00:00.000Z');

describe('event status', () => {
  it('treats an event as upcoming until its end time passes', () => {
    const event = makeEvent({
      id: 'a',
      startsAt: '2026-08-18T11:00:00.000Z',
      endsAt: '2026-08-18T13:00:00.000Z',
    });
    // Started an hour ago but still running — a reader arriving late should still
    // find it under "Upcoming", not filed away as history.
    expect(eventStatus(event, NOW)).toBe('upcoming');
  });

  it('falls back to the start time when no end time is given', () => {
    const event = makeEvent({ id: 'a', startsAt: '2026-08-18T11:00:00.000Z' });
    expect(eventStatus(event, NOW)).toBe('past');
  });

  it('files a same-day event later than now under upcoming, not past', () => {
    // e.g. it is 4pm and an event is added for 5pm the same day — it must land in
    // "Upcoming", never "Past", regardless of when during the day it is created.
    const fourPm = new Date('2026-08-18T16:00:00.000+05:30');
    const event = makeEvent({ id: 'a', startsAt: '2026-08-18T17:00:00.000+05:30' });
    expect(eventStatus(event, fourPm)).toBe('upcoming');
  });

  it('orders upcoming soonest-first and past most-recent-first', () => {
    const soon = makeEvent({ id: 'soon', startsAt: '2026-08-19T10:00:00.000Z' });
    const later = makeEvent({ id: 'later', startsAt: '2026-08-25T10:00:00.000Z' });

    expect(sortEvents([later, soon], 'upcoming').map((event) => event.id)).toEqual([
      'soon',
      'later',
    ]);
    expect(sortEvents([soon, later], 'past').map((event) => event.id)).toEqual(['later', 'soon']);
  });

  it('shows the cover on the card only when one exists and it has not been hidden', () => {
    const cover = { kind: 'remote' as const, url: 'https://x/cover.jpg' };
    expect(showsCoverOnCard(makeEvent({ id: 'a' }))).toBe(false);
    expect(showsCoverOnCard(makeEvent({ id: 'a', cover }))).toBe(true);
    expect(showsCoverOnCard(makeEvent({ id: 'a', cover, hideCoverOnCard: true }))).toBe(false);
    // Hiding it without a cover to begin with is a no-op, not an error.
    expect(showsCoverOnCard(makeEvent({ id: 'a', hideCoverOnCard: true }))).toBe(false);
  });

  it('labels every category, including unknown ones', () => {
    expect(eventCategoryLabel('urs')).toBe('Urs Mubarak');
    expect(eventCategoryLabel('other')).toBe('Program');
  });
});

describe('languages', () => {
  it('recognises the supported codes and rejects anything else', () => {
    expect(isLanguageCode('ur-Latn')).toBe(true);
    expect(isLanguageCode('fr')).toBe(false);
  });

  it('marks only Nastaliq Urdu as right-to-left, not Roman Urdu', () => {
    expect(isRtl('ur')).toBe(true);
    expect(isRtl('ur-Latn')).toBe(false);
  });

  it('sorts into the order the design shows the chips in', () => {
    expect(sortLanguages(['en', 'ur-Latn', 'hi', 'ur', 'gu'])).toEqual([
      'gu',
      'hi',
      'ur',
      'ur-Latn',
      'en',
    ]);
  });
});

describe('kalam', () => {
  const kalam: Kalam = {
    id: 'k1',
    title: 'Ya Nabi Salam Alaika',
    author: 'Imam al-Busiri',
    tags: ['salaam'],
    renditions: [
      { language: 'ur-Latn', lyrics: 'Ya Nabi salam alaika' },
      { language: 'ur', lyrics: 'یا نبی', pdf: { kind: 'remote', url: 'https://x/y.pdf' } },
      { language: 'gu' },
    ],
  };

  it('matches on title, author and tags, case-insensitively', () => {
    expect(matchesKalamQuery(kalam, 'nabi')).toBe(true);
    expect(matchesKalamQuery(kalam, 'BUSIRI')).toBe(true);
    expect(matchesKalamQuery(kalam, 'salaam')).toBe(true);
    expect(matchesKalamQuery(kalam, 'mustafa')).toBe(false);
  });

  it('treats an empty query as matching everything', () => {
    expect(matchesKalamQuery(kalam, '   ')).toBe(true);
  });

  it('opens in the preferred language when available', () => {
    expect(resolveRendition(kalam, 'ur')?.language).toBe('ur');
  });

  it('falls back to the first rendition when the preference is missing', () => {
    expect(resolveRendition(kalam, 'hi')?.language).toBe('ur-Latn');
  });

  it('falls back past a preferred rendition that has no content yet', () => {
    // 'gu' exists but has neither lyrics nor a PDF — opening it would strand the
    // reader on an empty screen while other languages have real content.
    expect(resolveRendition(kalam, 'gu')?.language).toBe('ur-Latn');
  });

  it('knows which reading modes a rendition supports', () => {
    expect(hasTextMode(findRendition(kalam, 'ur-Latn'))).toBe(true);
    expect(hasPdfMode(findRendition(kalam, 'ur-Latn'))).toBe(false);
    expect(hasPdfMode(findRendition(kalam, 'ur'))).toBe(true);
    // A rendition that has been created but not yet filled in.
    expect(hasTextMode(findRendition(kalam, 'gu'))).toBe(false);
  });

  it('sorts alphabetically, ascending', () => {
    const items: Kalam[] = [
      { id: 'b', title: 'Beta', author: '', renditions: [] },
      { id: 'a', title: 'Alpha', author: '', renditions: [] },
    ];
    expect(sortKalam(items).map((item) => item.id)).toEqual(['a', 'b']);
  });
});

describe('books', () => {
  const book = {
    id: 'b',
    title: 'Fazail-e-Amaal',
    author: 'Shaikh Zakariya',
    category: 'Tasawwuf' as const,
    language: 'Urdu',
    spineLabel: 'Fazail',
    downloadUrl: 'https://drive.google.com/x',
  };

  it('matches title and author', () => {
    expect(matchesBookQuery(book, 'fazail')).toBe(true);
    expect(matchesBookQuery(book, 'zakariya')).toBe(true);
    expect(matchesBookQuery(book, 'history')).toBe(false);
  });
});

describe('announcements', () => {
  it('sorts newest first', () => {
    const items = [
      { id: 'old', publishedAt: '2026-08-01T00:00:00.000Z' },
      { id: 'new', publishedAt: '2026-08-16T00:00:00.000Z' },
    ].map((partial) => ({
      kind: 'notice' as const,
      title: '',
      summary: '',
      body: '',
      ...partial,
    }));
    expect(sortAnnouncements(items).map((item) => item.id)).toEqual(['new', 'old']);
  });

  it('splits the body on blank lines and drops empties', () => {
    expect(announcementParagraphs('One\n\n\nTwo\n\n  ')).toEqual(['One', 'Two']);
  });
});

describe('contact validation', () => {
  it('accepts a well-formed message', () => {
    expect(
      validateContactMessage({
        name: 'Aftab',
        email: 'aftab@example.com',
        subject: 'Event correction',
        message: 'The Halqa Sharif time has changed.',
      }),
    ).toEqual({});
  });

  it('reports each invalid field separately', () => {
    const errors = validateContactMessage({
      name: 'A',
      email: 'not-an-email',
      subject: '',
      message: 'short',
    });
    expect(Object.keys(errors).sort()).toEqual(['email', 'message', 'name', 'subject']);
  });
});

describe('reader font size', () => {
  it('clamps to the supported range', () => {
    expect(clampReaderFontSize(2)).toBe(15);
    expect(clampReaderFontSize(99)).toBe(34);
    expect(clampReaderFontSize(21.4)).toBe(21);
  });

  it('names the size the way Settings shows it', () => {
    expect(readerFontSizeLabel(22)).toBe('Large · 22px');
    expect(readerFontSizeLabel(15)).toBe('Small · 15px');
  });
});
