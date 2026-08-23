// Deno edge function — no framework, just `Deno.serve` and raw `fetch`, matching
// this repo's dependency-light style (see admin/app.js talking to PostgREST
// directly). Triggered by one generic Postgres trigger function,
// `public.notify_push_fanout()`, defined in
// supabase/migrations/20260823000001_push_fanout_triggers.sql and
// supabase/migrations/20260823000002_content_publish_and_push.sql, attached
// to: AFTER UPDATE on events, AFTER INSERT/UPDATE on announcements, AFTER
// INSERT/UPDATE on kalam. It uses the pg_net extension to POST here directly
// — not Supabase Studio's Database Webhooks UI, so the whole setup is
// reproducible from a migration file. See docs/PUSH_NOTIFICATIONS.md.
//
// Every trigger POSTs the same shape Supabase's own Database Webhooks use:
//   { type: 'INSERT' | 'UPDATE' | 'DELETE', table, schema, record, old_record }
// `old_record` is null on INSERT.
//
// The `events`/`announcements`/`kalam` triggers fire on *every* insert/update
// (editing the description, cover image, etc. is still an UPDATE) — this
// function is what decides whether that edit is actually push-worthy: a
// newly published item, a reschedule, or a cancellation. Every branch
// requires the row to be currently `published` — nothing pushes about
// something nobody can see in the app yet.
//
// `data` on every outgoing push is exactly the app's `NotificationPayload` shape
// (src/notifications/types.ts) so the existing foreground handler and
// tap-to-navigate logic already work for these with no client change.
import { createClient } from 'npm:@supabase/supabase-js@2';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
// Auto-injected into every Supabase Edge Function — no manual secret needed.
// Required to read `devices` and `push_fanout_config`: RLS has no public
// SELECT policy on either table.
const SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

// Keep in sync with src/config/constants.ts NOTIFICATION_CHANNELS.
const CHANNELS = {
  eventReminders: 'event-reminders',
  announcements: 'announcements',
  kalam: 'kalam-updates',
};

type EventRecord = {
  id: string;
  title: string;
  starts_at: string;
  cancelled: boolean;
  published: boolean;
  venue_name: string | null;
  venue_city: string | null;
};

type AnnouncementRecord = {
  id: string;
  title: string;
  summary: string | null;
  published: boolean;
};

type KalamRecord = {
  id: string;
  title: string;
  published: boolean;
};

type WebhookPayload = {
  type: 'INSERT' | 'UPDATE' | 'DELETE';
  table: string;
  record: EventRecord | AnnouncementRecord | KalamRecord;
  old_record: EventRecord | AnnouncementRecord | KalamRecord | null;
};

type PushMessage = {
  title: string;
  body: string;
  channelId: string;
  data: {
    kind: 'eventUpdate' | 'announcement' | 'kalam';
    href: string;
    eventId?: string;
    announcementId?: string;
  };
  // Lets the OS collapse a re-send of the same notice (e.g. a retried webhook)
  // instead of stacking duplicates. See src/notifications/scheduler.ts's doc
  // comment for the matching design on the (not-yet-built) reminder push.
  collapseId: string;
};

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response('method not allowed', { status: 405 });
  }

  // The app's anon key is public/bundled, so JWT verification alone can't tell
  // "the trigger called this" apart from "anyone with the anon key called
  // this" — this shared secret is what does. The expected value lives in
  // `public.push_fanout_config` (service_role-only via RLS), set/rotated
  // purely via SQL — see docs/PUSH_NOTIFICATIONS.md. Deliberately not an
  // environment variable: this keeps the deployed function identical to
  // what's committed, with no secret material baked into either.
  const expectedSecret = await getWebhookSecret();
  if (!expectedSecret || req.headers.get('x-webhook-secret') !== expectedSecret) {
    return new Response('forbidden', { status: 403 });
  }

  let payload: WebhookPayload;
  try {
    payload = await req.json();
  } catch {
    return new Response('bad request', { status: 400 });
  }

  const message = buildMessage(payload);
  if (!message) return new Response('ok: no-op', { status: 200 });

  const prefColumn =
    message.data.kind === 'announcement'
      ? 'notify_announcements'
      : message.data.kind === 'kalam'
        ? 'notify_kalam_updates'
        : 'notify_event_reminders';

  const { data: devices, error } = await supabase.from('devices').select('token').eq(prefColumn, true);
  if (error) {
    console.error('[push-fanout] could not read devices', error);
    return new Response(error.message, { status: 500 });
  }
  if (!devices || devices.length === 0) return new Response('ok: no devices', { status: 200 });

  await sendExpoPush(
    devices.map((device: { token: string }) => ({ ...message, to: device.token })),
  );
  return new Response('ok', { status: 200 });
});

async function getWebhookSecret(): Promise<string | null> {
  const { data, error } = await supabase
    .from('push_fanout_config')
    .select('value')
    .eq('key', 'webhook_secret')
    .maybeSingle();
  if (error || !data) return null;
  return data.value as string;
}

/** True the moment a row becomes visible to the app: published now, and (on
 * an UPDATE) wasn't already published before this edit. On INSERT there's no
 * `old_record` to compare, so a row created already-published counts too. */
function justPublished(
  payload: WebhookPayload,
  record: { published: boolean },
  old: { published: boolean } | null,
): boolean {
  if (!record.published) return false;
  if (payload.type === 'INSERT') return true;
  return old !== null && !old.published;
}

function buildMessage(payload: WebhookPayload): PushMessage | null {
  if (payload.table === 'announcements') {
    const record = payload.record as AnnouncementRecord;
    const old = payload.old_record as AnnouncementRecord | null;
    if (!justPublished(payload, record, old)) return null;
    return {
      title: record.title,
      body: record.summary ?? '',
      channelId: CHANNELS.announcements,
      data: {
        kind: 'announcement',
        href: `/announcements/${record.id}`,
        announcementId: record.id,
      },
      collapseId: `announcement-${record.id}`,
    };
  }

  if (payload.table === 'kalam') {
    const record = payload.record as KalamRecord;
    const old = payload.old_record as KalamRecord | null;
    if (!justPublished(payload, record, old)) return null;
    return {
      title: 'New Kalam added',
      body: record.title,
      channelId: CHANNELS.kalam,
      data: { kind: 'kalam', href: `/kalam/${record.id}` },
      collapseId: `kalam-${record.id}`,
    };
  }

  if (payload.table === 'events' && payload.type === 'UPDATE' && payload.old_record) {
    const record = payload.record as EventRecord;
    const old = payload.old_record as EventRecord;

    if (!record.published) return null; // nothing to notify about while hidden

    if (!old.published) {
      // Newly published — first time this event is visible to anyone, so
      // this wins over any other field that happened to change in the same
      // edit (e.g. setting the final start time right before publishing).
      const venue = [record.venue_name, record.venue_city].filter(Boolean).join(', ');
      return {
        title: `New program: "${record.title}"`,
        body: `${formatStartsAt(record.starts_at)}${venue ? ` · ${venue}` : ''}`,
        channelId: CHANNELS.eventReminders,
        data: { kind: 'eventUpdate', href: `/event/${record.id}`, eventId: record.id },
        collapseId: `event-update-${record.id}`,
      };
    }

    // Already published before this edit — only cancellation and reschedule
    // are worth a push; every other field change is silent.
    if (record.cancelled && !old.cancelled) {
      const venue = [record.venue_name, record.venue_city].filter(Boolean).join(', ');
      return {
        title: `"${record.title}" has been cancelled`,
        body: venue || 'Check the app for details.',
        channelId: CHANNELS.eventReminders,
        data: { kind: 'eventUpdate', href: `/event/${record.id}`, eventId: record.id },
        collapseId: `event-update-${record.id}`,
      };
    }

    if (record.starts_at !== old.starts_at && !record.cancelled) {
      return {
        title: `"${record.title}" has a new time`,
        body: formatStartsAt(record.starts_at),
        channelId: CHANNELS.eventReminders,
        data: { kind: 'eventUpdate', href: `/event/${record.id}`, eventId: record.id },
        collapseId: `event-update-${record.id}`,
      };
    }
  }

  return null;
}

// No device/locale context on the server, unlike src/lib/datetime.ts — every
// event is in India, so this is fixed to Asia/Kolkata + en-IN rather than
// guessing a recipient's locale.
function formatStartsAt(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: 'numeric',
      month: 'long',
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return 'Check the app for the new time.';
  }
}

async function sendExpoPush(messages: (PushMessage & { to: string })[]): Promise<void> {
  const CHUNK_SIZE = 100; // Expo's recommended batch size per request.
  const chunks: (PushMessage & { to: string })[][] = [];
  for (let i = 0; i < messages.length; i += CHUNK_SIZE) {
    chunks.push(messages.slice(i, i + CHUNK_SIZE));
  }

  const results = await Promise.allSettled(
    chunks.map((chunk) =>
      fetch('https://exp.host/--/api/v2/push/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(chunk),
      }),
    ),
  );

  for (const result of results) {
    if (result.status === 'rejected') {
      console.error('[push-fanout] a chunk failed to send', result.reason);
    } else if (!result.value.ok) {
      console.error('[push-fanout] Expo push API returned', result.value.status);
    }
  }
}
