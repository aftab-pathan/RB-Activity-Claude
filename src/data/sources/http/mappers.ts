import {
  type Announcement,
  type AnnouncementKind,
  type Book,
  type BookCategory,
  type EventCategory,
  type ExternalLink,
  type Kalam,
  type KalamRendition,
  type LanguageCode,
  type RabbaniEvent,
  type ShijraDocument,
  isLanguageCode,
  remote,
} from '@/data/models';

import type { AnnouncementDto, BookDto, EventDto, KalamDto, ShijraDto } from './dto';

/**
 * DTO -> domain. Every mapper is total: it never throws on a missing optional
 * field, it substitutes a safe default instead, so one malformed record from the
 * backend cannot blank out a whole screen.
 */

const EVENT_CATEGORIES: Record<string, EventCategory> = {
  halqa: 'halqa',
  'halqa sharif': 'halqa',
  mehfil: 'mehfil',
  bayan: 'bayan',
  program: 'program',
  urs: 'urs',
  'urs mubarak': 'urs',
};

function toEventCategory(value: string | null | undefined): EventCategory {
  if (!value) return 'other';
  return EVENT_CATEGORIES[value.trim().toLowerCase()] ?? 'other';
}

const LINK_KINDS: ExternalLink['kind'][] = ['youtube', 'maps', 'web', 'download'];

function toLinkKind(value: string | null | undefined): ExternalLink['kind'] {
  const found = LINK_KINDS.find((kind) => kind === value);
  return found ?? 'web';
}

export function toEvent(dto: EventDto): RabbaniEvent {
  return {
    id: dto.id,
    title: dto.title,
    category: toEventCategory(dto.category),
    ...(dto.speaker_details ? { speakerDetails: dto.speaker_details } : {}),
    venue: {
      name: dto.venue.name,
      city: dto.venue.city,
      ...(dto.venue.maps_url ? { mapsUrl: dto.venue.maps_url } : {}),
    },
    startsAt: dto.starts_at,
    ...(dto.ends_at ? { endsAt: dto.ends_at } : {}),
    description: dto.description ?? '',
    ...(dto.cover_image_url ? { cover: remote(dto.cover_image_url) } : {}),
    links: (dto.links ?? []).map((link) => ({
      label: link.label,
      url: link.url,
      kind: toLinkKind(link.kind),
    })),
    ...(dto.cancelled ? { cancelled: true } : {}),
    ...(dto.highlighted ? { highlighted: true } : {}),
    ...(dto.hide_cover_on_card ? { hideCoverOnCard: true } : {}),
  };
}

function toRendition(dto: KalamDto['renditions'][number]): KalamRendition | null {
  if (!isLanguageCode(dto.language)) return null;
  return {
    language: dto.language,
    ...(dto.lyrics ? { lyrics: dto.lyrics } : {}),
    ...(dto.pdf_url ? { pdf: remote(dto.pdf_url) } : {}),
    ...(dto.updated_at ? { revision: dto.updated_at } : {}),
  };
}

export function toKalam(dto: KalamDto): Kalam {
  return {
    id: dto.id,
    title: dto.title,
    author: dto.author ?? 'Traditional',
    ...(dto.tags?.length ? { tags: dto.tags } : {}),
    renditions: dto.renditions
      .map(toRendition)
      .filter((rendition): rendition is KalamRendition => rendition !== null),
  };
}

export function toShijra(dto: ShijraDto): ShijraDocument | null {
  if (!isLanguageCode(dto.language)) return null;
  const language: LanguageCode = dto.language;
  return {
    id: dto.id,
    language,
    title: dto.title,
    description: dto.description ?? '',
    pageCount: dto.page_count ?? 0,
    source: remote(dto.pdf_url),
    ...(dto.revision ? { revision: dto.revision } : {}),
  };
}

const BOOK_CATEGORIES: BookCategory[] = ['Tasawwuf', 'Malfuzat', 'History', 'Kalam', 'Other'];

export function toBook(dto: BookDto): Book {
  const category = BOOK_CATEGORIES.find((value) => value === dto.category) ?? 'Other';
  const title = dto.title;
  return {
    id: dto.id,
    title,
    author: dto.author ?? 'Unknown',
    category,
    language: dto.language ?? '',
    ...(dto.cover_image_url ? { cover: remote(dto.cover_image_url) } : {}),
    spineLabel: dto.spine_label ?? title.split(/[\s-]/)[0] ?? title,
    ...(dto.download_url ? { downloadUrl: dto.download_url } : {}),
    ...(dto.size_label ? { sizeLabel: dto.size_label } : {}),
    ...(dto.pdf_url ? { pdfSource: remote(dto.pdf_url) } : {}),
    ...(dto.updated_at ? { revision: dto.updated_at } : {}),
  };
}

const ANNOUNCEMENT_KINDS: AnnouncementKind[] = ['important', 'event', 'notice'];

export function toAnnouncement(dto: AnnouncementDto): Announcement {
  const kind = ANNOUNCEMENT_KINDS.find((value) => value === dto.kind) ?? 'notice';
  const body = dto.body ?? '';
  return {
    id: dto.id,
    kind,
    title: dto.title,
    summary: dto.summary ?? body.split('\n')[0] ?? '',
    body,
    publishedAt: dto.published_at,
    ...(dto.image_url ? { image: remote(dto.image_url) } : {}),
    ...(dto.link ? { link: dto.link } : {}),
    ...(dto.related_event_id ? { relatedEventId: dto.related_event_id } : {}),
  };
}
