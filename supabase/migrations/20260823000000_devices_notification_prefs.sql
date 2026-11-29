-- Per-device notification preferences.
--
-- `devices` rows are anonymous (no user/account linkage), so a per-device
-- preference is the only way to let someone opt out of a category of push —
-- these mirror `NotificationPreferences` in src/store/settingsStore.ts 1:1 and
-- are what supabase/functions/push-fanout filters on before sending.
--
-- Defaults match `DEFAULTS.notifications` in settingsStore.ts.
alter table public.devices
  add column if not exists notify_event_reminders boolean not null default true,
  add column if not exists notify_announcements   boolean not null default true,
  add column if not exists notify_kalam_updates    boolean not null default false;
