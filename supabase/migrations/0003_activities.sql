-- 0003_activities.sql
-- Aba Atividades: contas conectadas, atividades e sessões

create table if not exists public.connected_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  platform text not null,
  platform_user_id text,
  platform_username text,
  avatar_url text,
  profile_url text,
  access_token_encrypted text, -- nunca expor ao frontend; usar apenas server-side/edge
  refresh_token_encrypted text,
  token_expires_at timestamptz,
  scopes text[] default '{}',
  status text not null default 'connected' check (status in ('connected','disconnected','error','pending')),
  last_sync_at timestamptz,
  last_error text,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, platform)
);
create index if not exists connected_accounts_user_idx on public.connected_accounts (user_id);
drop trigger if exists connected_accounts_set_updated_at on public.connected_accounts;
create trigger connected_accounts_set_updated_at before update on public.connected_accounts
  for each row execute procedure public.set_updated_at();

create table if not exists public.game_activities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  account_id uuid references public.connected_accounts(id) on delete set null,
  platform text not null,
  platform_game_id text,
  game_name text not null,
  cover_url text,
  playtime_minutes int check (playtime_minutes is null or playtime_minutes >= 0),
  last_played_at timestamptz,
  is_playing_now boolean not null default false,
  status text not null default 'offline' check (status in ('playing','recent','offline')),
  achievements_count int,
  source text not null default 'manual' check (source in ('api','manual','imported')),
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, platform, platform_game_id)
);
create index if not exists game_activities_user_idx on public.game_activities (user_id, updated_at desc);
create index if not exists game_activities_user_platform_idx on public.game_activities (user_id, platform);
drop trigger if exists game_activities_set_updated_at on public.game_activities;
create trigger game_activities_set_updated_at before update on public.game_activities
  for each row execute procedure public.set_updated_at();

create table if not exists public.activity_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  activity_id uuid references public.game_activities(id) on delete cascade,
  platform text not null,
  game_name text not null,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  duration_minutes int check (duration_minutes is null or duration_minutes >= 0),
  source text not null default 'manual' check (source in ('api','manual','imported')),
  created_at timestamptz not null default now()
);
create index if not exists activity_sessions_user_idx on public.activity_sessions (user_id, started_at desc);
create index if not exists activity_sessions_activity_idx on public.activity_sessions (activity_id, started_at desc);

create table if not exists public.activity_sync_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  account_id uuid references public.connected_accounts(id) on delete cascade,
  platform text not null,
  status text not null check (status in ('success','error','partial')),
  message text,
  synced_at timestamptz not null default now()
);
create index if not exists activity_sync_logs_user_idx on public.activity_sync_logs (user_id, synced_at desc);

-- RLS
alter table public.connected_accounts enable row level security;
alter table public.game_activities enable row level security;
alter table public.activity_sessions enable row level security;
alter table public.activity_sync_logs enable row level security;

drop policy if exists "connected_accounts select" on public.connected_accounts;
create policy "connected_accounts select" on public.connected_accounts for select using (user_id = auth.uid());
drop policy if exists "connected_accounts insert" on public.connected_accounts;
create policy "connected_accounts insert" on public.connected_accounts for insert with check (user_id = auth.uid());
drop policy if exists "connected_accounts update" on public.connected_accounts;
create policy "connected_accounts update" on public.connected_accounts for update using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "connected_accounts delete" on public.connected_accounts;
create policy "connected_accounts delete" on public.connected_accounts for delete using (user_id = auth.uid());

drop policy if exists "game_activities select" on public.game_activities;
create policy "game_activities select" on public.game_activities for select using (user_id = auth.uid());
drop policy if exists "game_activities insert" on public.game_activities;
create policy "game_activities insert" on public.game_activities for insert with check (user_id = auth.uid());
drop policy if exists "game_activities update" on public.game_activities;
create policy "game_activities update" on public.game_activities for update using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "game_activities delete" on public.game_activities;
create policy "game_activities delete" on public.game_activities for delete using (user_id = auth.uid());

drop policy if exists "activity_sessions select" on public.activity_sessions;
create policy "activity_sessions select" on public.activity_sessions for select using (user_id = auth.uid());
drop policy if exists "activity_sessions insert" on public.activity_sessions;
create policy "activity_sessions insert" on public.activity_sessions for insert with check (user_id = auth.uid());
drop policy if exists "activity_sessions update" on public.activity_sessions;
create policy "activity_sessions update" on public.activity_sessions for update using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "activity_sessions delete" on public.activity_sessions;
create policy "activity_sessions delete" on public.activity_sessions for delete using (user_id = auth.uid());

drop policy if exists "activity_sync_logs select" on public.activity_sync_logs;
create policy "activity_sync_logs select" on public.activity_sync_logs for select using (user_id = auth.uid());
drop policy if exists "activity_sync_logs insert" on public.activity_sync_logs;
create policy "activity_sync_logs insert" on public.activity_sync_logs for insert with check (user_id = auth.uid());

grant all privileges on all tables in schema public to anon, authenticated, service_role;
notify pgrst, 'reload schema';
