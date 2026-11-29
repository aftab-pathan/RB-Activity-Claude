-- Publish/visibility toggle across every content table, plus extending
-- push-fanout to notify on publish for events, kalam and announcements.
--
-- Default true on all five tables so nothing currently live is hidden by
-- this migration; from here on, unchecking "Published" in the admin page
-- hides an item from the public (anon) API via RLS, without deleting it —
-- the admin page itself always sees everything (service_role bypasses RLS).

alter table public.events            add column if not exists published boolean not null default true;
alter table public.kalam             add column if not exists published boolean not null default true;
alter table public.books             add column if not exists published boolean not null default true;
alter table public.announcements     add column if not exists published boolean not null default true;
alter table public.shijra_documents  add column if not exists published boolean not null default true;

alter policy "public read" on public.events           using (published = true);
alter policy "public read" on public.kalam             using (published = true);
alter policy "public read" on public.books              using (published = true);
alter policy "public read" on public.announcements      using (published = true);
alter policy "public read" on public.shijra_documents   using (published = true);

-- kalam_renditions has no `published` column of its own — it's keyed to its
-- parent kalam's visibility instead, closing what would otherwise be a gap:
-- fetching /kalam_renditions?kalam_id=eq.<hidden-id> directly would still
-- have worked even though the parent kalam is hidden from the app's own
-- queries (which only ever reach renditions through an already-visible
-- parent, but RLS shouldn't rely on that being the only path in).
alter policy "public read" on public.kalam_renditions
  using (exists (
    select 1 from public.kalam k
    where k.id = kalam_renditions.kalam_id and k.published = true
  ));

-- ---------------------------------------------------------------------------
-- Push fan-out trigger, unified.
--
-- One generic function (using TG_TABLE_NAME/TG_OP, which every trigger gets
-- automatically) replaces the previous per-table functions — it always just
-- forwards the full before/after row; every decision about whether an edit
-- is actually push-worthy (a publish, a reschedule, a cancellation, ...)
-- lives in supabase/functions/push-fanout, not here. See
-- docs/PUSH_NOTIFICATIONS.md.
-- ---------------------------------------------------------------------------
drop trigger if exists push_fanout_events_update on public.events;
drop trigger if exists push_fanout_announcements_insert on public.announcements;
drop function if exists public.notify_push_fanout_events();
drop function if exists public.notify_push_fanout_announcements();

create or replace function public.notify_push_fanout()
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
        'type', TG_OP,
        'table', TG_TABLE_NAME,
        'schema', 'public',
        'record', to_jsonb(NEW),
        'old_record', case when TG_OP = 'UPDATE' then to_jsonb(OLD) else null end
      ),
      timeout_milliseconds := 5000
    );
  end if;
  return NEW;
end;
$$;

-- `create function` grants EXECUTE to PUBLIC by default (plain Postgres
-- behaviour — unlike the functions in the previous migration, this one
-- wasn't created through a path that gives anon/authenticated their own
-- explicit grants instead, so `from public` is what actually removes it;
-- `from anon, authenticated` alone verified to leave PUBLIC's grant intact).
revoke execute on function public.notify_push_fanout() from public;

create trigger push_fanout_events_update
after update on public.events
for each row execute function public.notify_push_fanout();

create trigger push_fanout_announcements_insert
after insert on public.announcements
for each row execute function public.notify_push_fanout();
create trigger push_fanout_announcements_update
after update on public.announcements
for each row execute function public.notify_push_fanout();

create trigger push_fanout_kalam_insert
after insert on public.kalam
for each row execute function public.notify_push_fanout();
create trigger push_fanout_kalam_update
after update on public.kalam
for each row execute function public.notify_push_fanout();

-- books and shijra_documents deliberately have no push trigger: they get the
-- Published/RLS visibility control above, but no notification category
-- exists for them client-side (see docs/PUSH_NOTIFICATIONS.md).
