# Managing content

There is deliberately no in-app content-management UI (see the README). Content
lives directly in Supabase and is managed through one of two tools, both using the
project's `service_role` key against Supabase's auto-generated REST (PostgREST) and
Storage APIs — every table already has a `POST`/`PATCH`/`DELETE` endpoint with no
extra code required.

## Dev vs prod projects

There are **two** Supabase projects — always know which one you're pointed at
before saving anything:

| | Project ref | Purpose |
|---|---|---|
| **prod** | `lqsuibluhtgpzgkuxges` | The real project. `eas.json`'s `production` profile builds against this. |
| **dev** | `ioaahmdiesrerzbeuepb` | Schema-identical mirror, seeded with the same placeholder content. `.env.local` and `eas.json`'s `development`/`preview` profiles point here. Safe to break — edit, delete, or corrupt data here freely while testing. |

The dev project's schema (tables, RLS policies, storage buckets) is kept in sync
with prod **by hand** — there's no Supabase CLI/migrations setup yet, so if you add
a column or table to prod, remember to replicate it in dev too (or ask for that
explicitly next time). PDF/image URLs seeded into dev's rows point at prod's public
storage buckets rather than duplicated files — that's fine, they're public
read-only assets, but it means dev's *data* is isolated while its *media* is
shared with prod.

**Before pasting a `service_role` key into `admin/index.html` or the Postman
environment:** double-check which project's URL/key you're loading. Use the dev
project (`ioaahmdiesrerzbeuepb`) for anything experimental; only use prod
(`lqsuibluhtgpzgkuxges`) when you intentionally mean to change live content.

## The admin webpage (`admin/`)

The primary way to manage content: a small, dependency-free HTML/CSS/JS page at
`admin/index.html`. Open it directly in a browser (double-click the file — no build
step, no server needed) and it gives you list/create/edit/delete for every content
table, with file inputs that upload straight to Supabase Storage and fill in the
resulting public URL before saving — one "Save" click uploads the file _and_
writes the row.

**Setup (once):** open `admin/index.html`, paste your Supabase **Project URL** and
**`service_role` secret key** (both under **Project Settings → API** in the
Supabase dashboard) into the setup screen. These are stored only in that browser's
`localStorage` — never written to any file, never sent anywhere except the
Supabase project URL you enter.

**⚠️ The `service_role` key bypasses Row Level Security entirely.** Treat
`admin/index.html` exactly like the Postman collection below: a local,
trusted-operator-only tool. Never deploy it anywhere reachable by anyone else,
never commit the key anywhere, never share the browser profile it's stored in.

**Published:** every section below has a "Published (visible in the app)"
checkbox. Unchecked, a row is fully editable here but invisible to the app —
enforced by Row Level Security, not just hidden in the UI (a `published =
false` row simply isn't returned to the app's anon key at all; this page
still sees and edits it via `service_role`, which bypasses RLS). Use this to
prepare a future event, a Kalam whose renditions aren't added yet, or a
draft announcement, without it going live. Checking it — going from
unpublished to published — is also what sends that item's push notification
for Events, Kalam and Announcements (not Books or Shijra Sharif, which have
no notification category); see `docs/PUSH_NOTIFICATIONS.md`. Existing rows
were all migrated as published, so nothing already live was hidden by
adding this.

Sections, one per table:

- **Events** — title, category, `speaker_details` (free text — see below),
  venue, start/end time, description, cover image upload, `youtube_link`/
  `web_link`/`download_link`, cancelled/highlighted flags, and "Hide cover image
  on the event card" (`hide_cover_on_card` — the card in the list only; the
  event's own details page always shows the cover when one is set).
- **Kalam** — title, author, tags; open an existing Kalam to manage its
  per-language renditions (lyrics and/or a PDF upload) inline. Kalam always list
  alphabetically by title in the app — there is no manual ordering.
- **Shijra Sharif** — language, title, description, page count, PDF upload,
  revision label.
- **Books** — title, author, category, language, spine/size labels, cover image
  and PDF upload, download URL.
- **Announcements** — kind, title, summary, body, image upload, link, and a
  dropdown to relate it to an event.

**Rich text (Event description, Announcement body):** these two fields are a
real WYSIWYG editor — bold, italic, underline, strikethrough, text color, font
size, headings, bullet/numbered lists and links, formatted with the toolbar
above the field. What you see there is exactly what the app shows; it saves as
sanitised HTML (`sanitizeRichHtml` in `admin/app.js`), and the app's own
renderer (`src/lib/richHtml.ts` + `RichHtmlText`) understands precisely that
same tag/style vocabulary — the two are kept in sync deliberately, so changing
one means changing the other.

## Schema notes

- **No `speakers` table.** A speaker was never a fixed, reusable entity in
  practice, so `events.speaker_id` was replaced with a plain `speaker_details`
  text column — put whatever's useful there, e.g. `"Maulana Abdul Qadir — Muqarrir"`.
- **No `event_links` table.** Links live directly on `events` as
  `youtube_link`, `web_link` and `download_link` (each a plain URL, or leave
  null). A maps link belongs on `venue_maps_url`, same as before.
- `shijra_documents` is read by the app when `EXPO_PUBLIC_DATA_SOURCE=supabase` —
  see `SupabaseDataSource`. The `local` (bundled dummy content) data source still
  always serves the bundled Shijra PDFs, by design.

## The Postman collection (fallback)

`docs/postman/rabbani-activities.postman_collection.json` has Create/Get/List/
Update/Delete wired up for every table, plus a Storage folder for uploading
files — still valid for anyone who prefers Postman to a webpage, or for scripting
bulk changes. Import it and `docs/postman/rabbani-activities.postman_environment.json`
into Postman (**File → Import**, both files).

After importing, open the environment and paste your `service_role` key into
`service_role_key` (see Setup above) — everything else is pre-filled, including
example ids that match the seeded data (`evt-halqa-surat`, `klm-ya-nabi`, ...).
A collection-level pre-request script attaches `apikey`, `Authorization`,
`Content-Type` and `Prefer` headers to every request automatically.

### Adding an event

```
POST {{base_url}}/events
```

```json
{
  "id": "evt-mehfil-vapi",
  "title": "Mehfil-e-Naat",
  "category": "mehfil",
  "speaker_details": "Qari Ilyas Rabbani — Muqarrir",
  "venue_name": "Rabbani Markaz",
  "venue_city": "Vapi",
  "starts_at": "2026-09-12T19:00:00+05:30",
  "ends_at": "2026-09-12T22:00:00+05:30",
  "description": "An evening of naat and kalam.",
  "youtube_link": "https://www.youtube.com/@rabbaniactivities"
}
```

Set `"highlighted": true` to render the event card with the "bigger occasion"
styling (gold ring, deeper shadow, bolder title) — no text label is added, so use
it for genuinely major events like Urs Mubarak.

### Adding a Kalam

```
POST {{base_url}}/kalam
```

```json
{ "id": "klm-new-one", "title": "...", "author": "...", "tags": ["naat"] }
```

Then one row per language in `kalam_renditions`:

```
POST {{base_url}}/kalam_renditions
```

```json
{ "kalam_id": "klm-new-one", "language": "ur-Latn", "lyrics": "Line one\nLine two" }
```

or, for the common case — a typeset/calligraphy PDF instead of a transcription
(leave `lyrics` out entirely and the app shows the PDF only, no text toggle):

```json
{ "kalam_id": "klm-new-one", "language": "ur", "pdf_url": "https://.../klm-new-one-ur.pdf" }
```

`language` must be one of `en`, `ur`, `ur-Latn`, `gu`, `hi`. See "Uploading PDFs and
images" below for getting a `pdf_url` to point at.

### Editing or removing something

```
PATCH {{base_url}}/events?id=eq.evt-mehfil-vapi
DELETE {{base_url}}/events?id=eq.evt-mehfil-vapi
```

Same pattern for every table — filter with `?id=eq.<id>` (or any other column).

### Uploading PDFs and images (Storage)

Four public, read-only buckets exist: `shijra`, `kalam`, `books`, `media` (event
cover images and announcement images). The Postman collection's **Storage**
folder has an upload request for the original three — open one, pick the file in
the Body tab, and send. Or by hand, upload with the `service_role` key, same as
everywhere else in this doc:

```
POST https://<project-ref>.supabase.co/storage/v1/object/kalam/klm-new-one-ur.pdf
Headers: apikey, Authorization: Bearer <service_role>, Content-Type: application/pdf
Body: the raw file
```

The resulting public URL is:

```
https://<project-ref>.supabase.co/storage/v1/object/public/kalam/klm-new-one-ur.pdf
```

Put that URL in the row's `pdf_url` (`kalam_renditions`, `books`), `cover_image_url`
(`events`, `books`), or `image_url` (`announcements`) column. No anon upload policy
exists on these buckets — only `service_role` can write; everyone can read.

## Tables you can write to this way

`events`, `kalam`, `kalam_renditions`, `books`, `announcements`, `shijra_documents`.

`contact_messages` and `devices` are written by the app itself and are meant to
stay that way — reading them back needs the `service_role` key too
(`GET {{base_url}}/contact_messages`), since the app's own anon key deliberately
cannot list them.

`push_fanout_config` is internal to the push-notification pipeline (see
`docs/PUSH_NOTIFICATIONS.md`) — not app or content data, not meant to be
edited through this page or Postman; managed via SQL only.

## Seeing it in the app

Set `EXPO_PUBLIC_DATA_SOURCE=supabase` in `.env.local` (already has the project URL
and anon key filled in). Every content table now has an `updated_at` column bumped
automatically on save (via the `set_updated_at` trigger), which a backend
`content_versions` view rolls up per content type — the app polls that on
foreground/reconnect and invalidates just the content type that changed. In
practice: **an edit shows up the next time the app comes to the foreground or
regains connectivity**, no manual pull-to-refresh or restart needed — including
Kalam/Library PDFs, which used to be cached forever once resolved (a replaced PDF
now gets a fresh cache entry automatically, keyed off `updated_at`). See the
README's caching section (`useContentVersionSync`) for how this fits together.

If you need to see a change immediately rather than waiting for the next
foreground/reconnect, pull to refresh still works everywhere as before.

**Important for an already-installed dev client:** `EXPO_PUBLIC_*` values are baked
into the manifest embedded in the native binary at build time — a classic
dev-client app does **not** re-read them from a restarted Metro server, only the JS
bundle is served fresh. Changing `EXPO_PUBLIC_DATA_SOURCE` (or any other
`EXPO_PUBLIC_*` value) needs `npx expo run:android` / `run:ios` again to take
effect, not just `npm start`. (Confirmed directly: `Constants.expoConfig.extra`
kept reporting the value from the last native build until a rebuild ran, even
though the manifest Metro served over HTTP already had the new value.)
