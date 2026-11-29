import type {
  AnnouncementDto,
  BookDto,
  EventDto,
  KalamDto,
  ShijraDto,
} from '@/data/sources/http/dto';

/**
 * Supabase row shapes -> the same DTOs `HttpDataSource` already maps from.
 *
 * The Postgres columns are named to match the REST contract's snake_case fields
 * (`starts_at`, `cover_image_url`, ...) on purpose, so `src/data/sources/http/mappers.ts`
 * is reused unmodified — a malformed or partial Supabase row degrades exactly the
 * way a malformed REST response already does. Only the *shape* differs: Postgres
 * stores venue and link fields flat/relational, where the DTO nests them, so these
 * functions exist purely to re-nest a query result into the DTO shape.
 */

export type EventRow = {
  id: string;
  title: string;
  category: string | null;
  starts_at: string;
  ends_at: string | null;
  description: string | null;
  cover_image_url: string | null;
  cancelled: boolean | null;
  highlighted: boolean | null;
  hide_cover_on_card: boolean | null;
  venue_name: string;
  venue_city: string;
  venue_maps_url: string | null;
  speaker_details: string | null;
  youtube_link: string | null;
  web_link: string | null;
  download_link: string | null;
};

/**
 * `events` stores its links as flat, keyed columns (`youtube_link`, `web_link`,
 * `download_link`) rather than a separate relational table — this rebuilds the
 * `links` array shape `mappers.ts` already expects from just those columns.
 */
function eventRowToLinks(row: EventRow): EventDto['links'] {
  const links: NonNullable<EventDto['links']> = [];
  if (row.youtube_link)
    links.push({ label: 'Watch on YouTube', url: row.youtube_link, kind: 'youtube' });
  if (row.web_link) links.push({ label: 'Visit website', url: row.web_link, kind: 'web' });
  if (row.download_link)
    links.push({ label: 'Download', url: row.download_link, kind: 'download' });
  return links;
}

export function eventRowToDto(row: EventRow): EventDto {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    speaker_details: row.speaker_details,
    venue: { name: row.venue_name, city: row.venue_city, maps_url: row.venue_maps_url },
    starts_at: row.starts_at,
    ends_at: row.ends_at,
    description: row.description,
    cover_image_url: row.cover_image_url,
    links: eventRowToLinks(row),
    cancelled: row.cancelled,
    highlighted: row.highlighted,
    hide_cover_on_card: row.hide_cover_on_card,
  };
}

export type KalamRow = {
  id: string;
  title: string;
  author: string | null;
  tags: string[] | null;
  renditions:
    | {
        language: string;
        lyrics: string | null;
        pdf_url: string | null;
        updated_at: string | null;
      }[]
    | null;
};

export function kalamRowToDto(row: KalamRow): KalamDto {
  return {
    id: row.id,
    title: row.title,
    author: row.author,
    tags: row.tags,
    renditions: row.renditions ?? [],
  };
}

export type ShijraRow = {
  id: string;
  language: string;
  title: string;
  description: string | null;
  page_count: number | null;
  pdf_url: string;
  revision: string | null;
};

export function shijraRowToDto(row: ShijraRow): ShijraDto {
  return { ...row };
}

export type BookRow = {
  id: string;
  title: string;
  author: string | null;
  category: string | null;
  language: string | null;
  cover_image_url: string | null;
  spine_label: string | null;
  download_url: string | null;
  size_label: string | null;
  pdf_url: string | null;
  updated_at: string | null;
};

export function bookRowToDto(row: BookRow): BookDto {
  return { ...row };
}

export type AnnouncementRow = {
  id: string;
  kind: string | null;
  title: string;
  summary: string | null;
  body: string | null;
  published_at: string;
  image_url: string | null;
  link_label: string | null;
  link_url: string | null;
  related_event_id: string | null;
};

export function announcementRowToDto(row: AnnouncementRow): AnnouncementDto {
  return {
    id: row.id,
    kind: row.kind,
    title: row.title,
    summary: row.summary,
    body: row.body,
    published_at: row.published_at,
    image_url: row.image_url,
    link: row.link_label && row.link_url ? { label: row.link_label, url: row.link_url } : null,
    related_event_id: row.related_event_id,
  };
}
