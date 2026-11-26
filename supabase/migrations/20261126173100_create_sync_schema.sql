begin;

create extension if not exists pgcrypto with schema extensions;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text check (display_name is null or char_length(display_name) between 1 and 100),
  avatar_url text check (avatar_url is null or char_length(avatar_url) <= 2048),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  locale text not null default 'gu' check (char_length(locale) between 2 and 35),
  timezone text not null default 'UTC' check (char_length(timezone) between 1 and 100),
  reminders_enabled boolean not null default false,
  reminder_time time,
  settings jsonb not null default '{}'::jsonb check (jsonb_typeof(settings) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.user_vocabulary (
  id uuid primary key default extensions.gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  term_key text not null check (char_length(term_key) between 1 and 200),
  gujarati text not null check (char_length(gujarati) between 1 and 500),
  transliteration text,
  translation text not null check (char_length(translation) between 1 and 1000),
  status text not null default 'new'
    check (status in ('new', 'learning', 'familiar', 'mastered')),
  learned_at timestamptz,
  last_reviewed_at timestamptz,
  review_count integer not null default 0 check (review_count >= 0),
  correct_count integer not null default 0 check (correct_count >= 0),
  mistake_count integer not null default 0 check (mistake_count >= 0),
  favorite boolean not null default false,
  schedule jsonb not null default
    '{"repetitions":0,"intervalDays":0,"easeFactor":2.5}'::jsonb
    check (jsonb_typeof(schedule) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, term_key)
);

create table public.progress_events (
  id uuid primary key default extensions.gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  event_id uuid not null,
  event_type text not null check (char_length(event_type) between 1 and 100),
  lesson_id text check (lesson_id is null or char_length(lesson_id) between 1 and 200),
  occurred_at timestamptz not null,
  payload jsonb not null default '{}'::jsonb check (jsonb_typeof(payload) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, event_id)
);

create table public.lesson_completions (
  id uuid primary key default extensions.gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  completion_id text not null check (char_length(completion_id) between 1 and 300),
  lesson_id text not null check (char_length(lesson_id) between 1 and 200),
  completed_at timestamptz not null,
  score numeric(6, 3) check (score is null or (score >= 0 and score <= 100)),
  metadata jsonb not null default '{}'::jsonb check (jsonb_typeof(metadata) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, completion_id)
);

create table public.push_subscriptions (
  id uuid primary key default extensions.gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null check (char_length(endpoint) between 1 and 4096),
  p256dh text not null check (char_length(p256dh) between 1 and 512),
  auth text not null check (char_length(auth) between 1 and 512),
  user_agent text check (user_agent is null or char_length(user_agent) <= 1000),
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, endpoint)
);

create table public.reminder_deliveries (
  id uuid primary key default extensions.gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  channel text not null check (channel in ('push', 'email')),
  local_date date not null,
  status text not null default 'pending'
    check (status in ('pending', 'sent', 'failed', 'skipped')),
  provider_message_id text,
  attempted_at timestamptz,
  delivered_at timestamptz,
  error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, channel, local_date)
);

create index user_vocabulary_user_updated_idx
  on public.user_vocabulary (user_id, updated_at desc);
create index progress_events_user_occurred_idx
  on public.progress_events (user_id, occurred_at desc);
create index lesson_completions_user_completed_idx
  on public.lesson_completions (user_id, completed_at desc);
create index push_subscriptions_user_idx
  on public.push_subscriptions (user_id);
create index reminder_deliveries_user_date_idx
  on public.reminder_deliveries (user_id, local_date desc);

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();
create trigger user_preferences_set_updated_at
before update on public.user_preferences
for each row execute function public.set_updated_at();
create trigger user_vocabulary_set_updated_at
before update on public.user_vocabulary
for each row execute function public.set_updated_at();
create trigger progress_events_set_updated_at
before update on public.progress_events
for each row execute function public.set_updated_at();
create trigger lesson_completions_set_updated_at
before update on public.lesson_completions
for each row execute function public.set_updated_at();
create trigger push_subscriptions_set_updated_at
before update on public.push_subscriptions
for each row execute function public.set_updated_at();
create trigger reminder_deliveries_set_updated_at
before update on public.reminder_deliveries
for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;
alter table public.user_preferences enable row level security;
alter table public.user_vocabulary enable row level security;
alter table public.progress_events enable row level security;
alter table public.lesson_completions enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.reminder_deliveries enable row level security;

revoke all on table
  public.profiles,
  public.user_preferences,
  public.user_vocabulary,
  public.progress_events,
  public.lesson_completions,
  public.push_subscriptions,
  public.reminder_deliveries
from anon;

grant select, insert, update, delete on table
  public.profiles,
  public.user_preferences,
  public.user_vocabulary,
  public.progress_events,
  public.lesson_completions,
  public.push_subscriptions,
  public.reminder_deliveries
to authenticated;

create policy "profiles_select_own" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);
create policy "profiles_insert_own" on public.profiles
  for insert to authenticated with check ((select auth.uid()) = id);
create policy "profiles_update_own" on public.profiles
  for update to authenticated using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);
create policy "profiles_delete_own" on public.profiles
  for delete to authenticated using ((select auth.uid()) = id);

create policy "user_preferences_select_own" on public.user_preferences
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "user_preferences_insert_own" on public.user_preferences
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "user_preferences_update_own" on public.user_preferences
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "user_preferences_delete_own" on public.user_preferences
  for delete to authenticated using ((select auth.uid()) = user_id);

create policy "user_vocabulary_select_own" on public.user_vocabulary
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "user_vocabulary_insert_own" on public.user_vocabulary
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "user_vocabulary_update_own" on public.user_vocabulary
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "user_vocabulary_delete_own" on public.user_vocabulary
  for delete to authenticated using ((select auth.uid()) = user_id);

create policy "progress_events_select_own" on public.progress_events
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "progress_events_insert_own" on public.progress_events
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "progress_events_update_own" on public.progress_events
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "progress_events_delete_own" on public.progress_events
  for delete to authenticated using ((select auth.uid()) = user_id);

create policy "lesson_completions_select_own" on public.lesson_completions
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "lesson_completions_insert_own" on public.lesson_completions
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "lesson_completions_update_own" on public.lesson_completions
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "lesson_completions_delete_own" on public.lesson_completions
  for delete to authenticated using ((select auth.uid()) = user_id);

create policy "push_subscriptions_select_own" on public.push_subscriptions
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "push_subscriptions_insert_own" on public.push_subscriptions
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "push_subscriptions_update_own" on public.push_subscriptions
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "push_subscriptions_delete_own" on public.push_subscriptions
  for delete to authenticated using ((select auth.uid()) = user_id);

create policy "reminder_deliveries_select_own" on public.reminder_deliveries
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "reminder_deliveries_insert_own" on public.reminder_deliveries
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "reminder_deliveries_update_own" on public.reminder_deliveries
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "reminder_deliveries_delete_own" on public.reminder_deliveries
  for delete to authenticated using ((select auth.uid()) = user_id);

revoke all on function public.set_updated_at() from public;

commit;
