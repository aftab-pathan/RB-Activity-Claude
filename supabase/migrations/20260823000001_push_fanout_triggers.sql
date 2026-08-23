-- Wires up push-fanout entirely inside Postgres, via pg_net, instead of
-- Supabase Studio's Database Webhooks UI — so the whole setup (aside from the
-- two config values below) is reproducible from this one migration file on
-- both dev and prod.
--
-- Config (webhook secret + this project's own function URL) is deliberately
-- NOT inserted here — those two values are project-specific and one of them
-- is a secret, so they're set once per project via a plain SQL statement
-- outside of version control (see docs/PUSH_NOTIFICATIONS.md for the
-- one-liner and how to rotate it). This file only creates the (empty) table.
create table if not exists public.push_fanout_config (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);
alter table public.push_fanout_config enable row level security;
-- Deliberately no policies: unreadable via the anon/authenticated API roles,
-- same pattern as `devices`/`contact_messages` reads (see docs/CONTENT_ADMIN.md)
-- — only service_role (used by the edge function's Supabase client, and by
-- this file's SECURITY DEFINER trigger functions) can read it.

create extension if not exists pg_net;

-- AFTER UPDATE on events -> push-fanout. Fires on every UPDATE (editing the
-- description, cover image, etc. is still an UPDATE); the edge function is
-- what decides whether the edit was actually a reschedule/cancellation.
create or replace function public.notify_push_fanout_events()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_secret text;
  v_url text;
begin
  select value into v_secret from public.push_fanout_config where key = 'webhook_secret';
  select value into v_url from public.push_fanout_config where key = 'function_url';
  if v_secret is not null and v_url is not null then
    perform net.http_post(
      url := v_url,
      headers := jsonb_build_object('Content-Type', 'application/json', 'x-webhook-secret', v_secret),
      body := jsonb_build_object(
        'type', 'UPDATE',
        'table', 'events',
        'schema', 'public',
        'record', to_jsonb(NEW),
        'old_record', to_jsonb(OLD)
      ),
      timeout_milliseconds := 5000
    );
  end if;
  return NEW;
end;
$$;

drop trigger if exists push_fanout_events_update on public.events;
create trigger push_fanout_events_update
after update on public.events
for each row execute function public.notify_push_fanout_events();

-- AFTER INSERT on announcements -> push-fanout. Always produces a push.
create or replace function public.notify_push_fanout_announcements()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_secret text;
  v_url text;
begin
  select value into v_secret from public.push_fanout_config where key = 'webhook_secret';
  select value into v_url from public.push_fanout_config where key = 'function_url';
  if v_secret is not null and v_url is not null then
    perform net.http_post(
      url := v_url,
      headers := jsonb_build_object('Content-Type', 'application/json', 'x-webhook-secret', v_secret),
      body := jsonb_build_object(
        'type', 'INSERT',
        'table', 'announcements',
        'schema', 'public',
        'record', to_jsonb(NEW),
        'old_record', null
      ),
      timeout_milliseconds := 5000
    );
  end if;
  return NEW;
end;
$$;

drop trigger if exists push_fanout_announcements_insert on public.announcements;
create trigger push_fanout_announcements_insert
after insert on public.announcements
for each row execute function public.notify_push_fanout_announcements();

-- Both functions are SECURITY DEFINER and live in `public` (PostgREST's
-- exposed schema); Supabase grants EXECUTE on every new public function to
-- anon/authenticated by default, which would make them directly callable via
-- /rest/v1/rpc/notify_push_fanout_events — harmless in practice (Postgres
-- refuses to run a `returns trigger` function outside trigger context), but
-- revoked explicitly anyway: triggers fire regardless of EXECUTE grants
-- (the trigger mechanism doesn't check them), so there's no reason for
-- either role to hold one. `from public` alone doesn't touch this — anon and
-- authenticated hold their own explicit grants here, not an inherited one.
revoke execute on function public.notify_push_fanout_events() from anon, authenticated;
revoke execute on function public.notify_push_fanout_announcements() from anon, authenticated;
