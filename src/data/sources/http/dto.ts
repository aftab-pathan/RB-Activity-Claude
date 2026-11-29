/**
 * Wire shapes.
 *
 * These mirror the JSON the backend is expected to return and are intentionally
 * separate from the domain models: the backend may change field names, add nulls
 * or ship partial records, and the mappers absorb that instead of the UI.
 */

export type EventDto = {
  id: string;
  title: string;
  category?: string | null;
  speaker_details?: string | null;
  venue: { name: string; city: string; maps_url?: string | null };
  starts_at: string;
  ends_at?: string | null;
  description?: string | null;
  cover_image_url?: string | null;
  links?: { label: string; url: string; kind?: string | null }[] | null;
  cancelled?: boolean | null;
  /** Styling-only differentiator, no label — see `RabbaniEvent.highlighted`. */
  highlighted?: boolean | null;
  /** See `RabbaniEvent.hideCoverOnCard`. */
  hide_cover_on_card?: boolean | null;
};

export type KalamDto = {
  id: string;
  title: string;
  author?: string | null;
  tags?: string[] | null;
  renditions: {
    language: string;
    lyrics?: string | null;
    pdf_url?: string | null;
    updated_at?: string | null;
  }[];
};

export type ShijraDto = {
  id: string;
  language: string;
  title: string;
  description?: string | null;
  page_count?: number | null;
  pdf_url: string;
  revision?: string | null;
};

export type BookDto = {
  id: string;
  title: string;
  author?: string | null;
  category?: string | null;
  language?: string | null;
  cover_image_url?: string | null;
  spine_label?: string | null;
  download_url?: string | null;
  size_label?: string | null;
  pdf_url?: string | null;
  updated_at?: string | null;
};

export type AnnouncementDto = {
  id: string;
  kind?: string | null;
  title: string;
  summary?: string | null;
  body?: string | null;
  published_at: string;
  image_url?: string | null;
  link?: { label: string; url: string } | null;
  related_event_id?: string | null;
};

export type ListResponse<T> = { data: T[] };
export type ItemResponse<T> = { data: T };
