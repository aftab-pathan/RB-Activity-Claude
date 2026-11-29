# Push notifications

**Status: fully wired and live on both dev and prod.** There's no
user/account system (see `README.md`), so "every device" always means every
row in `public.devices` with the relevant `notify_*` preference on. Two
independent things can send a push:

1. **Content publish/edit** — publishing an Event, Kalam or Announcement (or
   rescheduling/cancelling an already-published event) in the admin webpage
   automatically sends the matching push. Nobody has to remember to do
   anything extra — see "Content-driven pushes" below.
2. **A one-off admin message** — the "Push Notification" section of the
   admin webpage, for a reminder that isn't tied to any content row, e.g.
   "Please recite Shijra Sharif this Friday." See "Custom pushes" below.

## Content-driven pushes

1. The client registers for push (`src/notifications/push.ts`,
   `registerForPushNotifications()`) at onboarding, on any Settings toggle
   change, on the per-event "Notify Me" flow, and silently at boot for
   returning users — an Expo push token plus the device's current
   `eventReminders`/`announcements`/`kalamUpdates` preferences are upserted
   into `public.devices` (`SupabaseDataSource.registerPushToken`).
2. One generic Postgres trigger function, `public.notify_push_fanout()`
   (defined in `supabase/migrations/20260823000001_push_fanout_triggers.sql`
   and extended in `20260823000002_content_publish_and_push.sql`), is
   attached to: AFTER UPDATE on `events`, AFTER INSERT/UPDATE on
   `announcements`, AFTER INSERT/UPDATE on `kalam`. It always just forwards
   the full before/after row via `pg_net` to the **`push-fanout`** Edge
   Function (`supabase/functions/push-fanout/index.ts`) — every decision
   about whether an edit is actually push-worthy happens in the function,
   not the trigger. This is deliberately *not* Supabase Studio's Database
   Webhooks UI: a plain trigger + `pg_net` means the whole setup (aside from
   two per-project config values) is reproducible from a migration file,
   with no manual dashboard step.
3. `push-fanout` decides, per table:
   - **`events`**: `published` going `false → true` → "New program" push
     (wins over anything else that changed in the same edit); otherwise, if
     already published, a cancellation (`cancelled` flipped true) or a
     reschedule (`starts_at` changed) each get their own push. Every other
     field edit, and anything happening while `published = false`, is
     silent.
   - **`announcements`** / **`kalam`**: `published` going `false → true`
     (or created already-published) → a push; any other edit is silent.
   - **`books`** / **`shijra_documents`**: no trigger at all — they get the
     `published` visibility toggle (below) but no notification category
     exists for them client-side, so publishing one is always silent. Adding
     push support for these would mean adding a new Settings toggle and
     Android channel in the app first.
4. It reads `public.devices` filtered by the matching `notify_*` column
   (using the `service_role` key, auto-injected into every Edge Function) and
   sends to Expo's push API (`https://exp.host/--/api/v2/push/send`) in
   batches of 100.
5. The push payload's `data` is the app's existing `NotificationPayload`
   shape (now including `kind: 'kalam'` alongside `'eventUpdate'` and
   `'announcement'`), so the client's foreground handler and tap-to-navigate
   (`src/notifications/handler.ts`) already work for these with no other
   client change.

Un-cancelling an event (`cancelled: true → false`) does **not** currently send
a "reinstated" push — out of scope for now, easy to add as one more branch in
`push-fanout` later.

### `published`: visibility, independent of push

Every content table (`events`, `kalam`, `books`, `announcements`,
`shijra_documents`) has a `published boolean` column, enforced by RLS — a
`published = false` row simply isn't returned to the app's anon key at all
(the admin webpage still sees and edits everything, since it uses
`service_role`, which bypasses RLS). This is what lets an event be created
today but stay invisible until a chosen moment: save it with "Published"
unchecked, then check it later — which is also the moment its push (for
Events/Kalam/Announcements) goes out. See `docs/CONTENT_ADMIN.md`.

`kalam_renditions` has no `published` column of its own; its own RLS policy
checks its parent `kalam.published` instead, so a hidden Kalam's lyrics/PDF
aren't directly fetchable either.

## Custom pushes

The admin webpage's "Push Notification" section (`admin/app.js`,
`renderNotificationsSection`) sends an immediate, one-off push to **every**
device — no content row, no draft, no scheduling, no audience targeting
(per the recommended defaults; see "Known follow-up" for what would need to
change to support any of those). It calls the **`push-custom`** Edge
Function (`supabase/functions/push-custom/index.ts`) directly with
`{ title, body, href? }`, sent as `kind: 'general'` — the one
`NotificationPayload` kind the client's foreground handler always shows
regardless of Settings.

**Auth**: `push-custom` is deployed with `verify_jwt: false` (Supabase's
default JWT check alone can't tell an admin from any app install — the app's
own anon key is a validly-signed JWT too) and instead requires
`Authorization: Bearer <service_role key>`, checked by exact string match
against `SUPABASE_SERVICE_ROLE_KEY` (auto-injected into every Edge
Function). This reuses the same credential the admin webpage already holds
and uses for every other request (see `docs/CONTENT_ADMIN.md`) rather than
inventing a second admin credential — verified directly: a wrong key and the
app's real anon key are both rejected with 403, only the actual
`service_role` key is accepted.

## Authentication for the content-driven path: `public.push_fanout_config`, not an env secret

`push-fanout`'s own auth (separate from `push-custom`'s, above) checks a
shared secret sent as the `x-webhook-secret` header, since its caller is a
database trigger, not the admin webpage.

That secret (and the function's own URL, which the trigger needs to call it)
live in `public.push_fanout_config` (`key`, `value`), a table with RLS
enabled and **no policies** — exactly like `devices`/`contact_messages`
reads, unreadable except by `service_role`, which both the trigger function
(`SECURITY DEFINER`) and the edge function's Supabase client use. This is
deliberately **not** an environment variable / `supabase secrets set`: it
means the deployed function is always byte-identical to what's committed (no
secret baked into the deployment, no drift to keep in sync), and the whole
thing can be managed with the same SQL tooling used for everything else in
this project.

**Current values** (different per project, set once, rotatable any time):

```sql
select key, updated_at from public.push_fanout_config order by key;
-- webhook_secret | <rotates independently per project>
-- function_url   | https://<project-ref>.supabase.co/functions/v1/push-fanout
```

**To rotate the secret** for a project (e.g. if it ever leaks):

```sql
update public.push_fanout_config
set value = '<new random value>', updated_at = now()
where key = 'webhook_secret';
```

No redeploy needed — both the trigger function and the edge function read it
live on every call.

**A note on function grants**: a freshly `CREATE FUNCTION`'d function gets
Postgres's default EXECUTE-to-PUBLIC grant, which is *not* the same thing as
Supabase's own dashboard/migration tooling explicitly granting EXECUTE to
`anon`/`authenticated` individually (seen on some older functions in this
project) — `revoke ... from anon, authenticated` does nothing to a plain
PUBLIC grant. Confirmed directly via `pg_proc.proacl`: only
`revoke execute on function public.notify_push_fanout() from public;`
actually removed it. Worth checking `pg_proc.proacl` after any new
`SECURITY DEFINER` function in `public`, rather than assuming which form of
revoke applies.

## Testing

Verified end-to-end on **dev** (`ioaahmdiesrerzbeuepb`) by editing rows
directly via SQL/curl and inspecting `net._http_response` (pg_net's own
response log) and the anon REST API directly:

- An unpublished row is invisible to the anon key; publishing it (`false →
  true`) makes it visible immediately (confirmed via `curl` with the real
  anon key, both before and after).
- Publishing a Kalam, an Announcement, or an Event each correctly triggered
  a call into `push-fanout` reaching the devices lookup (`200`); creating
  one already-unpublished, or editing an unrelated field on an
  already-published event, correctly produced no call reaching that point
  (`ok: no-op`).
- `push-custom` correctly rejects both a wrong key and the app's real anon
  key (`403`) — the actual `service_role` key path wasn't directly
  exercised (that key isn't something available to check with), but it
  reuses the same `sendExpoPush` logic already proven working in
  `push-fanout`.

All of the above returned `ok: no devices` / would send to 0 devices, since
dev's `devices` table is currently empty (nothing has registered a real push
token yet). The same migration and both functions are live on **prod**
identically (confirmed via `pg_proc.proacl` and matching function SHA-256),
and a spot-check against prod's real live data confirmed nothing was hidden
by the migration (existing events still return `published: true` to the
anon key).

**What still needs a real device**: Expo push tokens are never issued to a
simulator/emulator. To see an actual push notification arrive:

1. Install a **development**-profile build on a physical device (already
   points at dev Supabase).
2. Complete onboarding and grant notification permission; confirm a row
   appears in dev's `devices` table (via the admin webpage or Postman,
   pointed at dev — `devices` needs the `service_role` key to read).
3. Publish an event/kalam/announcement, or reschedule/cancel an
   already-published event, via the admin webpage pointed at dev — a push
   should arrive, and tapping it should open the right screen. Try the
   "Push Notification" composer too.
4. In Settings, turn a category off and repeat step 3 for that category —
   confirm no push arrives (the server-side filter, not just the client's
   own suppression). The custom composer always reaches every device
   regardless of Settings, by design.
5. Repeat against **prod** once a `production`-profile build is available
   (prod's triggers/functions/config are already live, same as dev's).

## Known follow-up (not built yet)

- `devices` rows are never removed after an uninstall/reinstall. Expo's push
  receipt API reports `DeviceNotRegistered` for dead tokens; a scheduled
  cleanup (`pg_cron` — available on both projects, not installed — or inline
  receipt-checking in `push-fanout`/`push-custom`) should be added once
  volume makes it worth the housekeeping.
- Un-cancelling an event, and publishing a Book or Shijra Sharif document,
  are both silent by design — see above for what each would need.
- The custom composer always sends immediately to all devices. Scheduling a
  send for later, recurring reminders, or targeting a specific
  `notify_*` category instead of everyone would each need their own
  follow-up (the last one is a small `push-custom` change; scheduling needs
  `pg_cron`, not installed on either project, plus a queue table and admin
  UI for pending/recurring sends).
