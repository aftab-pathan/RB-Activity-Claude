# Rabbani Activities

A cross-platform mobile app for the Rabbani Silsila — programs, Kalam, the Shijra
Sharif, the library and announcements, in one place.

Built with **Expo SDK 57 / React Native 0.86**, TypeScript in strict mode, and
`expo-router` for file-based navigation. The whole app runs today on bundled dummy
content; moving it to a real backend is a configuration change, not a rewrite.

---

## Quick start

```bash
npm install

# Type check, lint and unit tests
npm run verify

# Development (requires a dev build — see below)
npm start
```

### Why a development build is required

`expo-notifications` no longer delivers notifications inside Expo Go, and the PDF
viewer is a native view. Both need a development build:

```bash
npx expo prebuild --clean        # generates ios/ and android/
npm run ios                      # or: npm run android
```

`npx expo start` alone is enough for anything that does not touch notifications or
the PDF viewer.

### Scripts

| Script                                | What it does                                                    |
| ------------------------------------- | --------------------------------------------------------------- |
| `npm run verify`                      | `typecheck` + `lint` + `test:ci` — run this before every commit |
| `npm run typecheck`                   | `tsc --noEmit`                                                  |
| `npm run lint`                        | ESLint, zero warnings tolerated                                 |
| `npm test`                            | Jest                                                            |
| `npm run export:native`               | Production Metro bundle for iOS and Android                     |
| `npm run assets:brand`                | Regenerates icons, splash mark and the Jali tiles               |
| `npm run build:android` / `build:ios` | EAS production builds                                           |

---

## Architecture

```
src/
  app/              expo-router routes — thin compositions only
  components/       ui/ (primitives) · layout/ · feedback/ · feature components
  features/         one folder per feature: React Query hooks + interaction logic
  data/
    models/         domain types + pure domain functions (no I/O)
    sources/        ContentDataSource: local/ (dummy) and http/ (REST)
    repositories/   domain logic over a data source
    container.ts    composition root — THE BACKEND SWITCH
  store/            zustand stores, persisted (settings, reminders, inbox, onboarding)
  notifications/    channels, permissions, scheduler, tap routing, push seam
  theme/            tokens, typography, ThemeProvider
  lib/              storage, query client, dates, errors
  config/           env (typed build config) and product constants
```

The rule the codebase enforces: **screens ask questions, they never answer them.**
A screen renders a hook; the hook calls a repository; the repository calls a data
source. No component imports a data source, and no business rule lives in a screen.

### Layers

- **Models** are pure: `eventStatus()`, `matchesKalamQuery()`, `sortLanguages()`,
  `validateContactMessage()`. Fully unit tested, no mocking needed.
- **Repositories** own domain logic — what counts as "past", how lists sort, how a
  bundled PDF resolves to a file URI.
- **Hooks** wrap repositories in TanStack Query, so loading / error / retry /
  refetch / offline caching are handled once.
- **Screens** compose components.

---

## Data: dummy today, backend tomorrow

Everything flows through one interface, `ContentDataSource`
(`src/data/sources/types.ts`). Three implementations ship:

| Implementation       | Used when                          | Behaviour                                                                            |
| -------------------- | ---------------------------------- | ------------------------------------------------------------------------------------ |
| `LocalDataSource`    | default                            | Bundled fixtures with simulated latency, cancellation and optional failure injection |
| `SupabaseDataSource` | `EXPO_PUBLIC_DATA_SOURCE=supabase` | Supabase Postgres via `@supabase/supabase-js`, schema in `docs/CONTENT_ADMIN.md`     |
| `HttpDataSource`     | `EXPO_PUBLIC_DATA_SOURCE=http`     | Generic REST client against `EXPO_PUBLIC_API_BASE_URL`                               |

Switching is environment variables only. **No screen, hook or component changes.**

```bash
EXPO_PUBLIC_DATA_SOURCE=supabase
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_...

# or, against a generic REST backend instead:
EXPO_PUBLIC_DATA_SOURCE=http
EXPO_PUBLIC_API_BASE_URL=https://api.rabbaniactivities.org/v1
```

`SupabaseDataSource` (`src/data/sources/supabase/`) reuses the exact DTO types and
mappers `HttpDataSource` uses — the Postgres columns are named to match the REST
contract below (`starts_at`, `cover_image_url`, ...), so `rows.ts` is the only new
mapping code; a malformed Supabase row degrades exactly the way a malformed REST
response already does. There is still no in-app content-management UI — see
`docs/CONTENT_ADMIN.md` for adding/editing content via Postman against Supabase's
auto-generated REST API in the meantime, using the `service_role` key (which never
ships in the app; the app only ever holds the public anon/publishable key). Row
Level Security is on for every table: public read, no anon write except the two
app-driven exceptions below.

`LocalDataSource` is deliberately asynchronous and cancellable, so the UI has been
built against realistic conditions from the first screen — the loading skeletons,
retry buttons and offline states are exercised in development, not bolted on later.

### The API contract the backend needs to satisfy

| Method | Endpoint             | Response                        |
| ------ | -------------------- | ------------------------------- |
| GET    | `/events`            | `{ data: EventDto[] }`          |
| GET    | `/events/:id`        | `{ data: EventDto }`            |
| GET    | `/kalam`             | `{ data: KalamDto[] }`          |
| GET    | `/kalam/:id`         | `{ data: KalamDto }`            |
| GET    | `/shijra`            | `{ data: ShijraDto[] }`         |
| GET    | `/books`             | `{ data: BookDto[] }`           |
| GET    | `/announcements`     | `{ data: AnnouncementDto[] }`   |
| GET    | `/announcements/:id` | `{ data: AnnouncementDto }`     |
| POST   | `/contact-messages`  | `204`                           |
| POST   | `/devices`           | `204` — push token registration |

Wire shapes are in `src/data/sources/http/dto.ts`. They are intentionally separate
from the domain models: `src/data/sources/http/mappers.ts` absorbs nulls, unknown
enum values and partial records, so one malformed row from the backend degrades to
a default instead of blanking a screen. That behaviour is unit tested.

A few fields worth knowing about: `EventDto.highlighted` renders the event card with
distinct styling (a gold ring, deeper shadow, bolder title) for a bigger occasion —
styling only, no "Featured"/"Major" text is ever added — independent of whether the
event has a cover photo. `EventDto.hide_cover_on_card` keeps the cover off that same
compact card while leaving it on the event's own details page, for a photo (a scanned
notice, a ledger) that only reads at full size. `KalamDto.renditions[].pdf_url`
and `BookDto.pdf_url` are direct PDFs the app can open in-app (see "Kalam and the
reading experience" and "Shijra Sharif and PDFs" below) — both are optional, and
their absence just means that content falls back to text-only (Kalam) or an
external download link only (books).

Events, speakers, venues, announcements, Kalam, Kalam translations and library
books are all modelled as backend-owned content. **No admin panel or event-
management UI exists in this project**, by design — an external system creates and
updates events.

### Offline and caching policy

The TanStack Query cache (`src/lib/queryClient.ts`) is persisted to disk for seven
days (`QUERY_CACHE_TIME_MS`). The app opens with the last-known content while
offline — Kalam, books, events, announcements all render from cache — and only
shows an error when there is genuinely nothing cached yet. `keepPreviousData` means
a background refetch never blanks a screen that already has content, and a failed
refetch silently keeps whatever was already on screen (unit tested — see Testing).
A quiet banner explains the offline state; nothing is blocked by it.

Two staleness tiers, not one:

- **Operational content** (events, kalam, announcements, books) — `staleTime` 5
  minutes (`QUERY_STALE_TIME_MS`): refetches in the background on reconnect/focus,
  but the cached list renders instantly first.
- **Content that essentially never changes** (Shijra Sharif) — `staleTime` Infinity
  (`QUERY_STALE_TIME_STATIC_MS`, see `useShijraDocuments`): fetched once and then
  served from cache indefinitely, no repeated network hit on every open. Bundled
  Shijra PDFs are also unpacked to a local file once via `expo-asset` and reused
  from that local URI afterwards — see `ShijraRepository.resolveUri`. Pull-to-
  refresh still bypasses both.

Both tiers are still driven by *time* — a 5-minute window, or "until reinstall".
`useContentVersionSync` (`src/lib/contentVersionSync.ts`) adds an *active* signal on
top: it polls the backend's `content_versions` view (one row per content type, its
latest `updated_at`) on the same foreground/reconnect triggers everything else
already uses, and when a type's version has moved since it was last seen,
invalidates just that type's queries — so an admin edit shows up on the next
foreground/reconnect instead of waiting out the 5-minute window (or, for Kalam/
Library PDFs, forever — see below). It only runs when the data source implements
`getContentVersions` (Supabase does; local/HTTP are a no-op).

Resolved PDFs (Kalam renditions, Library books, Shijra documents) are cached to
disk under a **revision-aware key** — `kalam-<id>-<lang>-<revision>`,
`book-<id>-<revision>`, `shijra-<id>-<revision>` — sourced from each row's
`updated_at` (Shijra additionally has a manual `revision` column, for when a new
edition should be flagged deliberately rather than by timestamp). Replacing the
PDF on an existing row bumps the key, so the old cached file is left alone and the
new one downloads under its own name — see `resolveMediaUri`
(`src/lib/mediaCache.ts`) and each repository's `resolveUri`.

Lists (`FlatList` on every list screen) are windowed/virtualized rather than
paginated — only the rows near the viewport are ever mounted — so scroll
performance stays flat as real content grows past today's small fixture set. Date-
and location-based filtering (events already expose `venue.city` via
`EventRepository.listCities()`) is the natural next step once real content volume
warrants it.

---

## Notifications

**"Notify Me" schedules a local one-shot notification for `event start − 30 min`.**

That is a deliberate choice rather than a placeholder. A push-only design would
mean no reminders at all until the backend exists, and would still fail for users
who are offline or have a poor connection at the moment the push is sent. Local
scheduling works today, works offline, and works with dummy data.

The path to production push is additive, not a rewrite:

1. The local schedule stays as the reliable path.
2. The backend pushes the same reminder with `collapse_id` (iOS) / `tag` (Android)
   set to the event id, so the OS de-duplicates the two.
3. `syncReminders()` runs on every events refresh and reconciles the OS schedule
   against the latest data — rescheduling when the backend moves an event,
   cancelling when it is cancelled or has passed. This is what makes local
   reminders correct once events stop being static. It is unit tested.
4. `registerForPushNotifications()` (`src/notifications/push.ts`) is written and
   waiting; call it once permission is granted and implement `POST /devices`.

Push payloads carry the same `NotificationPayload` shape as local reminders, so the
existing foreground handler and tap-routing already work for them — a push can open
any screen by setting `href`, with no client release.

Other behaviour worth knowing:

- Permission is requested **in context** — when the user taps "Notify Me" or
  enables a category in Settings — never at cold launch.
- Three Android channels (reminders, announcements, Kalam) so users can manage them
  separately in system settings.
- The foreground handler respects the per-category Settings toggles, suppressing a
  notification whose category has been switched off — including one the server sent.
- Turning "Event reminders" off cancels everything already scheduled.
- Every reminder also writes an entry to the in-app inbox, which works offline and
  needs no backend endpoint.

---

## Kalam and the reading experience

- Search across title, author and tags; runs client-side against the cached list, so
  it is instant and works offline.
- Four languages ship — Gujarati, Hindi, Urdu, Roman Urdu — and the language set is
  a single table (`src/data/models/language.ts`); adding one is one entry plus
  backend content.
- **Script drives layout**: Nastaliq Urdu renders in Noto Nastaliq at 2.6× leading,
  right-aligned, `writingDirection: rtl`. Gujarati and Devanagari get their own Noto
  faces. Roman Urdu stays Latin and left-to-right — it is Urdu transliterated, not
  Urdu script, and treating it as RTL is a common bug.
- RTL is applied **per text block**, not by flipping the whole app, so a
  right-to-left Kalam never rearranges the surrounding chrome.
- Reader text size is a global preference, shared with Settings — someone who needs
  larger text needs it everywhere.
- Full-screen mode keeps the screen awake, which is the point of reading in a mehfil.
- A rendition is either **text** (`lyrics`, reflows and scales) or a **PDF**
  (`pdf` — a typeset/calligraphy sheet that can't be transcribed), or both. Most
  Kalam ship a PDF only — when a rendition has no `lyrics`, the reader shows the PDF
  directly with no Text/PDF toggle to choose from, since there is nothing to switch
  to. `hasTextMode()` / `hasPdfMode()` (`src/data/models/kalam.ts`) decide which.
  PDF mode opens the same full-screen viewer Shijra and Library books use, with
  native pinch-to-zoom, rather than an inline image — image-based Kalam (pinch/pan/
  double-tap on a static picture) has been replaced by this.

---

## PDFs — Shijra Sharif, Kalam and the Library

Shijra documents, Kalam PDF renditions and Library books all resolve through the
same `MediaSource` union (`bundled` or `remote`) and the same cache
(`src/lib/mediaCache.ts`), so a file can move from the app binary to backend
storage without touching any viewer. Bundled files unpack via `expo-asset`; a
remote file downloads **once**, into the app's own sandboxed storage
(`expo-file-system`'s `Paths.document`), and is served from there on every later
open — no `WRITE_EXTERNAL_STORAGE` needed, which this app deliberately never
requests (see `app.config.ts`). One shared route,
`src/app/document/[id].tsx` (`?type=shijra|book|kalam`), renders whichever kind of
document it's given.

Rendering uses `react-native-pdf-renderer`, which draws with the platform's own
engine (`PdfRenderer` on Android, `PDFKit` on iOS). No bundled JS renderer, no
WebView, no network round trip — bundled documents open offline. It is isolated
behind `src/components/pdf/PdfDocumentView.tsx`; swapping the library is one file.

Library books additionally keep `downloadUrl` (an external Drive/publisher link)
as the always-available fallback action; `pdfSource` is optional and, when
present, adds a "View" action that opens the same in-app viewer instead of only
linking out.

---

## Deviations from the design

Six, each deliberate:

1. **No community selection.** The design's third onboarding step offered a
   community picker, and Settings showed a "Community" row. The brief is explicit
   that Rabbani Activities is a single platform — every user sees every program,
   wherever it is held. The onboarding step now explains reminders and asks for
   notification permission in context. `EventRepository.listCities()` already
   exposes the data a future location filter would need.
2. **No profile avatar in the home header.** The design showed initials in a circle.
   There is no account system, so initials with nothing behind them would be
   misleading. The notifications bell remains.
3. **No search button in the PDF viewer.** Neither platform's PDF engine exposes a
   text-search API. Rather than ship a control that does nothing, that slot is now
   an immersive/hide-chrome toggle. Search can return if the renderer gains it.
4. **Portrait everywhere except the PDF viewer**, which may rotate — a wide Shijra
   page is far easier to read in landscape.
5. **No category tabs in the Library.** Plain title/author search only, for a
   simpler first pass. `LibraryRepository.listCategories()` still exists; a
   category or author filter can be reintroduced as a dedicated control later
   without changing the search hook's shape.
6. **The Home announcement banner dismisses itself once opened**, rather than
   staying pinned until a new announcement replaces it. `useAnnouncementUiStore`
   persists the last-viewed announcement id; the banner returns only when
   `AnnouncementRepository.latest()` actually changes.

---

## Accessibility

- Every icon-only control has an `accessibilityLabel`; every interactive element has
  a role and state.
- Minimum 44pt touch targets, enforced by `IconButton` via hit slop.
- Composite rows (an event card, the Notify Me switch) are announced as one element
  with full context rather than as a pile of fragments.
- Text scales with the OS setting up to a 1.6× cap, so large-text users get larger
  text without the card layouts collapsing. The Kalam reader opts out, because it
  has its own explicit size control.
- Loading, empty and error states are announced (`progressbar`, `summary`, `alert`).
- Pinch-to-zoom always has a button equivalent.

---

## Store readiness

**Permissions requested: one.** `POST_NOTIFICATIONS` on Android 13+. Everything
else is explicitly blocked in `app.config.ts`, including `SCHEDULE_EXACT_ALARM` —
reminders use inexact alarms, which Play Store policy prefers and which are
plenty accurate for a 30-minute-ahead reminder.

- iOS privacy manifest declared, `usesNonExemptEncryption: false`, no tracking, no
  collected data types.
- External links open in an in-app browser tab (SFSafariViewController / Chrome
  Custom Tab) and are labelled as leaving the app.
- Privacy Policy and Terms links are configurable and surfaced in More and About.
- Three build flavours (development / preview / production) with separate bundle
  identifiers, so they install side by side. See `eas.json`.
- Nothing sensitive is stored. `AsyncStorage` holds only preferences and reminder
  bookkeeping; if credentials are ever introduced, use `expo-secure-store`.

### Before release

1. **Replace the placeholder Shijra PDFs** in `assets/pdf/` with the real documents
   from the markaz. The bundled ones are clearly marked placeholders.
2. Set the real contact email, phone, Privacy Policy and Terms URLs (`.env` /
   EAS environment variables).
3. Create the EAS project and set `EAS_PROJECT_ID`; configure release signing
   (`eas credentials`).
4. Replace the dummy content, or point `EXPO_PUBLIC_DATA_SOURCE=http` at the
   backend once it exists.
5. Review the generated app icon and splash mark with the community before
   submission — they are drawn from the brand sheet, not supplied artwork.
6. Run `npx expo-doctor` on a machine with network access; two of its checks
   (config schema, React Native Directory) require it.

---

## Assumptions and known limitations

- Contact Us has no backend, so submission falls back to the user's mail client
  with the message pre-filled. It is never silently dropped.
- The app interface is English only. `appLanguage` exists in settings and the i18n
  seam is in place; Kalam and Shijra content is already multilingual.
- Announcement bodies are plain text with blank-line paragraph breaks — no Markdown
  or HTML dependency, and no injection surface.
- The in-app notification inbox is device-local; it does not sync across devices.
- The generated brand assets, placeholder PDFs and sample Kalam sheets are produced
  by `tools/generate-brand-assets.py` and `tools/generate-content-assets.py`, so
  they are reproducible rather than opaque binaries.
- `react-native-pdf-renderer` has not been exercised on a physical device in this
  environment; verify the Shijra viewer on both platforms in the first dev build.

---

## Testing

97 tests across 8 suites, covering the parts where a bug would be silent:

- Domain rules — upcoming/past boundaries, sorting, search matching, language and
  script selection, validation.
- Repositories against a fake data source — including that every event is listed
  regardless of city (the community rule made executable), and that resolving a
  PDF for a book/Kalam rendition/Shijra document without one fails as `notFound`.
- DTO mappers against partial and malformed backend records.
- Supabase row → DTO adapters, so a Supabase-backed read degrades exactly like a
  malformed REST response would.
- Reminder scheduling — the 30-minute rule, permission outcomes, no double-booking,
  and reconciliation when the backend moves or cancels an event.
- Components — accessibility labels, RTL lyric layout, and that cached content
  survives a failed background refetch.

```bash
npm test
npm run test:ci     # with coverage thresholds
```
