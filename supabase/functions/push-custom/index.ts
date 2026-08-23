// Deno edge function — admin-composed one-off push, called directly from the
// admin webpage's new "Push Notification" section (admin/app.js), not from
// any database trigger. For a reminder that isn't tied to any event, kalam
// or announcement row — e.g. "Please recite Shijra Sharif this Friday."
//
// Sends to every device unconditionally (no `notify_*` preference filter —
// there's no dedicated category for an arbitrary admin message), tagged
// `kind: 'general'` in the app's `NotificationPayload`, which the client's
// foreground handler already always allows through regardless of Settings.
// See docs/PUSH_NOTIFICATIONS.md.
import { createClient } from 'npm:@supabase/supabase-js@2';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
// Auto-injected into every Supabase Edge Function. Doubles as this
// function's own auth check below — the same secret the admin webpage
// already holds and uses directly against Supabase's REST API (see
// admin/app.js, docs/CONTENT_ADMIN.md) is reused here rather than inventing
// a second admin credential.
const SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

type RequestBody = {
  title: string;
  body: string;
  href?: string;
};

function isRequestBody(value: unknown): value is RequestBody {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.title === 'string' &&
    v.title.trim().length > 0 &&
    typeof v.body === 'string' &&
    v.body.trim().length > 0 &&
    (v.href === undefined || typeof v.href === 'string')
  );
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return json({ error: 'method not allowed' }, 405);
  }

  // Deliberately not Supabase's default JWT verification (this function is
  // deployed with verify_jwt: false): the app's own anon key is a validly
  // signed JWT too, so that check alone can't distinguish an admin from any
  // app install. An exact match against the project's own service_role key
  // — the same credential that already gates every write in admin/app.js —
  // is the actual admin check here.
  const authHeader = req.headers.get('authorization') ?? '';
  const token = authHeader.replace(/^Bearer\s+/i, '');
  if (!token || token !== SERVICE_ROLE_KEY) {
    return json({ error: 'forbidden' }, 403);
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return json({ error: 'bad request' }, 400);
  }
  if (!isRequestBody(body)) {
    return json({ error: 'title and body are required' }, 400);
  }

  const { data: devices, error } = await supabase.from('devices').select('token');
  if (error) {
    console.error('[push-custom] could not read devices', error);
    return json({ error: error.message }, 500);
  }
  if (!devices || devices.length === 0) {
    return json({ sent: 0 });
  }

  const message = {
    title: body.title.trim(),
    body: body.body.trim(),
    data: { kind: 'general' as const, ...(body.href ? { href: body.href } : {}) },
  };

  await sendExpoPush(devices.map((device: { token: string }) => ({ ...message, to: device.token })));
  return json({ sent: devices.length });
});

function json(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

async function sendExpoPush(messages: Record<string, unknown>[]): Promise<void> {
  const CHUNK_SIZE = 100; // Expo's recommended batch size per request.
  const chunks: Record<string, unknown>[][] = [];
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
      console.error('[push-custom] a chunk failed to send', result.reason);
    } else if (!result.value.ok) {
      console.error('[push-custom] Expo push API returned', result.value.status);
    }
  }
}
