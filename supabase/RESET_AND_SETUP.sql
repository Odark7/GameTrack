-- RESET_AND_SETUP.sql (GameTrack) GAMETRACK-RESET-V2
-- Se voce esta vendo erro de last_read_at, voce NAO esta rodando este arquivo.
-- Rode este arquivo INTEIRO no Supabase SQL Editor (SQL Editor > New query > cole tudo > Run).
-- Seguro para banco vazio ou parcialmente configurado.

begin;

-- Limpa objetos antigos (se existirem)
drop trigger if exists on_auth_user_created on auth.users;

drop function if exists public.handle_new_user() cascade;
drop function if exists public.set_updated_at() cascade;
drop function if exists public.is_friend(uuid) cascade;
drop function if exists public.is_conversation_member(uuid) cascade;
drop function if exists public.is_member(uuid) cascade;
drop function if exists public.update_posts_count() cascade;
drop function if exists public.update_comments_count() cascade;
drop function if exists public.update_post_likes_count() cascade;

drop table if exists public.blocked_users cascade;
drop table if exists public.reports cascade;
drop table if exists public.gameplay_logs cascade;
drop table if exists public.custom_list_games cascade;
drop table if exists public.custom_lists cascade;
drop table if exists public.user_achievements cascade;
drop table if exists public.achievements cascade;
drop table if exists public.notifications cascade;
drop table if exists public.messages cascade;
drop table if exists public.conversation_members cascade;
drop table if exists public.conversations cascade;
drop table if exists public.comments cascade;
drop table if exists public.post_likes cascade;
drop table if exists public.posts cascade;
drop table if exists public.friendships cascade;
drop table if exists public.friend_requests cascade;
drop table if exists public.activity_sync_logs cascade;
drop table if exists public.activity_sessions cascade;
drop table if exists public.game_activities cascade;
drop table if exists public.connected_accounts cascade;
drop table if exists public.user_games cascade;
drop table if exists public.games cascade;
drop table if exists public.profiles cascade;

drop type if exists public.conversation_type cascade;
drop type if exists public.friend_request_status cascade;
drop type if exists public.game_status cascade;


-- =========================
-- SCHEMA (0001)
-- =========================
-- GameTrack - Schema inicial
-- Execute no SQL Editor do Supabase (ou via supabase db push)
-- ExtensÃµes
create extension if not exists "pgcrypto";

-- =========================
-- PROFILES
-- =========================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique,
  display_name text,
  bio text,
  avatar_url text,
  banner_url text,
  favorite_platforms text[] default '{}',
  favorite_game_ids bigint[] default '{}',
  is_public boolean not null default true,
  library_public boolean not null default true,
  profile_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint username_length check (username is null or char_length(username) between 3 and 24),
  constraint username_format check (username is null or username ~ '^[a-zA-Z0-9_]+$')
);
create index if not exists profiles_username_idx on public.profiles (lower(username));

-- Cria perfil automaticamente ao registrar
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- updated_at automÃ¡tico
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at before update on public.profiles
  for each row execute procedure public.set_updated_at();

-- =========================
-- GAMES (cache local da IGDB)
-- =========================
create table if not exists public.games (
  id bigint primary key, -- IGDB id
  slug text,
  name text not null,
  summary text,
  cover_url text,
  cover_thumb_url text,
  first_release_date date,
  genres text[] default '{}',
  platforms text[] default '{}',
  developer text,
  publisher text,
  rating numeric(5,2),
  rating_count int,
  igdb_url text,
  website_url text,
  raw jsonb,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index if not exists games_name_idx on public.games using gin (to_tsvector('simple', name));
create index if not exists games_slug_idx on public.games (slug);

-- =========================
-- USER_GAMES (biblioteca)
-- =========================
create type public.game_status as enum ('playing', 'completed', 'dropped', 'want_to_play');

create table if not exists public.user_games (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  game_id bigint not null references public.games(id) on delete cascade,
  status public.game_status not null default 'want_to_play',
  rating numeric(4,1) check (rating is null or (rating >= 0 and rating <= 10)),
  review text,
  hours_played numeric(10,1) check (hours_played is null or hours_played >= 0),
  platform text,
  difficulty text,
  started_at date,
  finished_at date,
  is_favorite boolean not null default false,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, game_id)
);
create index if not exists user_games_user_idx on public.user_games (user_id);
create index if not exists user_games_game_idx on public.user_games (game_id);
create index if not exists user_games_status_idx on public.user_games (user_id, status);
drop trigger if exists user_games_set_updated_at on public.user_games;
create trigger user_games_set_updated_at before update on public.user_games
  for each row execute procedure public.set_updated_at();

-- =========================
-- SOCIAL: amizades
-- =========================
create type public.friend_request_status as enum ('pending', 'accepted', 'declined');

create table if not exists public.friend_requests (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles(id) on delete cascade,
  receiver_id uuid not null references public.profiles(id) on delete cascade,
  status public.friend_request_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (sender_id, receiver_id),
  check (sender_id <> receiver_id)
);
create index if not exists friend_requests_receiver_idx on public.friend_requests (receiver_id, status);

create table if not exists public.friendships (
  id uuid primary key default gen_random_uuid(),
  user_a uuid not null references public.profiles(id) on delete cascade,
  user_b uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  check (user_a < user_b),
  unique (user_a, user_b)
);
create index if not exists friendships_a_idx on public.friendships (user_a);
create index if not exists friendships_b_idx on public.friendships (user_b);

-- =========================
-- POSTS / FEED
-- =========================
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  content text,
  image_url text,
  game_id bigint references public.games(id) on delete set null,
  type text not null default 'post' check (type in ('post','review','achievement','activity')),
  visibility text not null default 'public' check (visibility in ('public','friends')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists posts_user_idx on public.posts (user_id, created_at desc);
create index if not exists posts_created_idx on public.posts (created_at desc);
drop trigger if exists posts_set_updated_at on public.posts;
create trigger posts_set_updated_at before update on public.posts
  for each row execute procedure public.set_updated_at();

create table if not exists public.post_likes (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  content text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists comments_post_idx on public.comments (post_id, created_at asc);
drop trigger if exists comments_set_updated_at on public.comments;
create trigger comments_set_updated_at before update on public.comments
  for each row execute procedure public.set_updated_at();

-- =========================
-- CHAT / MENSAGENS
-- =========================
create type public.conversation_type as enum ('global', 'game', 'direct');

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  type public.conversation_type not null,
  game_id bigint references public.games(id) on delete cascade,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (game_id) -- uma sala por jogo
);

create table if not exists public.conversation_members (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  last_read_at timestamptz not null default now(),
  primary key (conversation_id, user_id)
);
alter table public.conversation_members add column if not exists last_read_at timestamptz not null default now();
create index if not exists conv_members_user_idx on public.conversation_members (user_id);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  content text not null check (char_length(content) <= 2000),
  created_at timestamptz not null default now()
);
create index if not exists messages_conv_idx on public.messages (conversation_id, created_at desc);

-- =========================
-- NOTIFICAÃ‡Ã•ES
-- =========================
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  type text not null,
  title text not null,
  body text,
  data jsonb default '{}',
  read boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_idx on public.notifications (user_id, read, created_at desc);

-- =========================
-- CONQUISTAS
-- =========================
create table if not exists public.achievements (
  key text primary key,
  name text not null,
  description text not null,
  icon text not null,
  points int not null default 10
);

insert into public.achievements (key, name, description, icon, points) values
  ('first_step', 'Primeiro Passo', 'Adicionou o primeiro jogo Ã  biblioteca.', 'Footprints', 10),
  ('first_finish', 'Primeiro Final', 'Zerou o primeiro jogo.', 'Flag', 20),
  ('collector', 'Colecionador', 'Adicionou 20 jogos Ã  biblioteca.', 'Library', 30),
  ('veteran', 'Veterano', 'Zerou 50 jogos.', 'Medal', 80),
  ('critic', 'CrÃ­tico', 'Publicou 10 avaliaÃ§Ãµes.', 'PenLine', 30),
  ('social', 'Social', 'Adicionou 10 amigos.', 'Users', 30),
  ('explorer', 'Explorador', 'Jogou 5 gÃªneros diferentes.', 'Compass', 40)
on conflict (key) do nothing;

create table if not exists public.user_achievements (
  user_id uuid not null references public.profiles(id) on delete cascade,
  achievement_key text not null references public.achievements(key) on delete cascade,
  unlocked_at timestamptz not null default now(),
  primary key (user_id, achievement_key)
);

-- =========================
-- LISTAS PERSONALIZADAS
-- =========================
create table if not exists public.custom_lists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text,
  is_public boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists custom_lists_user_idx on public.custom_lists (user_id);
drop trigger if exists custom_lists_set_updated_at on public.custom_lists;
create trigger custom_lists_set_updated_at before update on public.custom_lists
  for each row execute procedure public.set_updated_at();

create table if not exists public.custom_list_games (
  list_id uuid not null references public.custom_lists(id) on delete cascade,
  game_id bigint not null references public.games(id) on delete cascade,
  note text,
  position int not null default 0,
  added_at timestamptz not null default now(),
  primary key (list_id, game_id)
);

-- =========================
-- DIÃRIO DE GAMEPLAY
-- =========================
create table if not exists public.gameplay_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  game_id bigint references public.games(id) on delete set null,
  title text,
  content text not null,
  image_url text,
  played_at date not null default current_date,
  created_at timestamptz not null default now()
);
create index if not exists gameplay_logs_user_idx on public.gameplay_logs (user_id, played_at desc);

-- =========================
-- REPORTS / BLOCKS
-- =========================
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  target_user_id uuid references public.profiles(id) on delete set null,
  message_id uuid references public.messages(id) on delete set null,
  post_id uuid references public.posts(id) on delete set null,
  reason text not null,
  details text,
  created_at timestamptz not null default now()
);

create table if not exists public.blocked_users (
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

-- Sala global padrÃ£o
insert into public.conversations (id, type)
values ('00000000-0000-0000-0000-000000000001', 'global')
on conflict (id) do nothing;


-- =========================
-- RLS (0002)
-- =========================
-- RLS policies for GameTrack
alter table public.profiles enable row level security;
alter table public.games enable row level security;
alter table public.user_games enable row level security;
alter table public.friend_requests enable row level security;
alter table public.friendships enable row level security;
alter table public.posts enable row level security;
alter table public.post_likes enable row level security;
alter table public.comments enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages enable row level security;
alter table public.notifications enable row level security;
alter table public.achievements enable row level security;
alter table public.user_achievements enable row level security;
alter table public.custom_lists enable row level security;
alter table public.custom_list_games enable row level security;
alter table public.gameplay_logs enable row level security;
alter table public.reports enable row level security;
alter table public.blocked_users enable row level security;

-- helpers
create or replace function public.is_member(conv uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.conversation_members m
    where m.conversation_id = conv and m.user_id = auth.uid()
  );
$$;

create or replace function public.is_friend(other uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.friendships f
    where (f.user_a = auth.uid() and f.user_b = other)
       or (f.user_b = auth.uid() and f.user_a = other)
  );
$$;

-- PROFILES
drop policy if exists "profiles select" on public.profiles;
create policy "profiles select" on public.profiles for select using (
  is_public = true or id = auth.uid() or public.is_friend(id)
);
drop policy if exists "profiles insert" on public.profiles;
create policy "profiles insert" on public.profiles for insert with check (id = auth.uid());
drop policy if exists "profiles update" on public.profiles;
create policy "profiles update" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());

-- GAMES (cache pÃºblico de leitura; escrita autenticada via app)
drop policy if exists "games select" on public.games;
create policy "games select" on public.games for select using (true);
drop policy if exists "games insert" on public.games;
create policy "games insert" on public.games for insert to authenticated with check (true);
drop policy if exists "games update" on public.games;
create policy "games update" on public.games for update to authenticated using (true) with check (true);

-- USER_GAMES
drop policy if exists "user_games select" on public.user_games;
create policy "user_games select" on public.user_games for select using (
  user_id = auth.uid()
  or exists (
    select 1 from public.profiles p
    where p.id = user_games.user_id and p.is_public = true and p.library_public = true
  )
  or (public.is_friend(user_id) and exists (
    select 1 from public.profiles p where p.id = user_games.user_id and p.library_public = true
  ))
);
drop policy if exists "user_games insert" on public.user_games;
create policy "user_games insert" on public.user_games for insert with check (user_id = auth.uid());
drop policy if exists "user_games update" on public.user_games;
create policy "user_games update" on public.user_games for update using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "user_games delete" on public.user_games;
create policy "user_games delete" on public.user_games for delete using (user_id = auth.uid());

-- FRIEND REQUESTS
drop policy if exists "friend_requests select" on public.friend_requests;
create policy "friend_requests select" on public.friend_requests for select using (sender_id = auth.uid() or receiver_id = auth.uid());
drop policy if exists "friend_requests insert" on public.friend_requests;
create policy "friend_requests insert" on public.friend_requests for insert with check (sender_id = auth.uid() and sender_id <> receiver_id);
drop policy if exists "friend_requests update" on public.friend_requests;
create policy "friend_requests update" on public.friend_requests for update using (receiver_id = auth.uid() or sender_id = auth.uid());
drop policy if exists "friend_requests delete" on public.friend_requests;
create policy "friend_requests delete" on public.friend_requests for delete using (sender_id = auth.uid() or receiver_id = auth.uid());

-- FRIENDSHIPS
drop policy if exists "friendships select" on public.friendships;
create policy "friendships select" on public.friendships for select using (user_a = auth.uid() or user_b = auth.uid());
drop policy if exists "friendships insert" on public.friendships;
create policy "friendships insert" on public.friendships for insert with check (user_a = auth.uid() or user_b = auth.uid());
drop policy if exists "friendships delete" on public.friendships;
create policy "friendships delete" on public.friendships for delete using (user_a = auth.uid() or user_b = auth.uid());

-- POSTS
drop policy if exists "posts select" on public.posts;
create policy "posts select" on public.posts for select using (
  visibility = 'public'
  or user_id = auth.uid()
  or (visibility = 'friends' and public.is_friend(user_id))
);
drop policy if exists "posts insert" on public.posts;
create policy "posts insert" on public.posts for insert with check (user_id = auth.uid());
drop policy if exists "posts update" on public.posts;
create policy "posts update" on public.posts for update using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "posts delete" on public.posts;
create policy "posts delete" on public.posts for delete using (user_id = auth.uid());

-- POST LIKES
drop policy if exists "post_likes select" on public.post_likes;
create policy "post_likes select" on public.post_likes for select using (true);
drop policy if exists "post_likes insert" on public.post_likes;
create policy "post_likes insert" on public.post_likes for insert with check (user_id = auth.uid());
drop policy if exists "post_likes delete" on public.post_likes;
create policy "post_likes delete" on public.post_likes for delete using (user_id = auth.uid());

-- COMMENTS
drop policy if exists "comments select" on public.comments;
create policy "comments select" on public.comments for select using (
  exists (select 1 from public.posts p where p.id = comments.post_id and (p.visibility = 'public' or p.user_id = auth.uid() or (p.visibility = 'friends' and public.is_friend(p.user_id))))
);
drop policy if exists "comments insert" on public.comments;
create policy "comments insert" on public.comments for insert with check (user_id = auth.uid());
drop policy if exists "comments update" on public.comments;
create policy "comments update" on public.comments for update using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "comments delete" on public.comments;
create policy "comments delete" on public.comments for delete using (user_id = auth.uid());

-- CONVERSATIONS
drop policy if exists "conversations select" on public.conversations;
create policy "conversations select" on public.conversations for select using (
  type in ('global','game') or public.is_member(id)
);
drop policy if exists "conversations insert" on public.conversations;
create policy "conversations insert" on public.conversations for insert to authenticated with check (
  (type = 'global') or (type = 'game') or (type = 'direct' and created_by = auth.uid())
);

-- CONVERSATION MEMBERS
drop policy if exists "conversation_members select" on public.conversation_members;
create policy "conversation_members select" on public.conversation_members for select using (
  user_id = auth.uid() or public.is_member(conversation_id)
);
drop policy if exists "conversation_members insert" on public.conversation_members;
create policy "conversation_members insert" on public.conversation_members for insert with check (
  user_id = auth.uid() or (
    exists (select 1 from public.conversations c where c.id = conversation_id and c.created_by = auth.uid())
  )
);
drop policy if exists "conversation_members update" on public.conversation_members;
create policy "conversation_members update" on public.conversation_members for update using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "conversation_members delete" on public.conversation_members;
create policy "conversation_members delete" on public.conversation_members for delete using (user_id = auth.uid());

-- MESSAGES
drop policy if exists "messages select" on public.messages;
create policy "messages select" on public.messages for select using (
  exists (
    select 1 from public.conversations c
    where c.id = messages.conversation_id
      and (c.type in ('global','game') or public.is_member(c.id))
  )
);
drop policy if exists "messages insert" on public.messages;
create policy "messages insert" on public.messages for insert with check (
  user_id = auth.uid()
  and exists (
    select 1 from public.conversations c
    where c.id = messages.conversation_id
      and (c.type in ('global','game') or public.is_member(c.id))
  )
);
drop policy if exists "messages delete" on public.messages;
create policy "messages delete" on public.messages for delete using (user_id = auth.uid());

-- NOTIFICATIONS
drop policy if exists "notifications select" on public.notifications;
create policy "notifications select" on public.notifications for select using (user_id = auth.uid());
drop policy if exists "notifications update" on public.notifications;
create policy "notifications update" on public.notifications for update using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "notifications insert" on public.notifications;
create policy "notifications insert" on public.notifications for insert with check (actor_id = auth.uid() or actor_id is null);

-- ACHIEVEMENTS
drop policy if exists "achievements select" on public.achievements;
create policy "achievements select" on public.achievements for select using (true);
drop policy if exists "user_achievements select" on public.user_achievements;
create policy "user_achievements select" on public.user_achievements for select using (true);
drop policy if exists "user_achievements insert" on public.user_achievements;
create policy "user_achievements insert" on public.user_achievements for insert with check (user_id = auth.uid());

-- CUSTOM LISTS
drop policy if exists "custom_lists select" on public.custom_lists;
create policy "custom_lists select" on public.custom_lists for select using (is_public = true or user_id = auth.uid());
drop policy if exists "custom_lists insert" on public.custom_lists;
create policy "custom_lists insert" on public.custom_lists for insert with check (user_id = auth.uid());
drop policy if exists "custom_lists update" on public.custom_lists;
create policy "custom_lists update" on public.custom_lists for update using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "custom_lists delete" on public.custom_lists;
create policy "custom_lists delete" on public.custom_lists for delete using (user_id = auth.uid());

drop policy if exists "custom_list_games select" on public.custom_list_games;
create policy "custom_list_games select" on public.custom_list_games for select using (
  exists (select 1 from public.custom_lists l where l.id = list_id and (l.is_public = true or l.user_id = auth.uid()))
);
drop policy if exists "custom_list_games insert" on public.custom_list_games;
create policy "custom_list_games insert" on public.custom_list_games for insert with check (
  exists (select 1 from public.custom_lists l where l.id = list_id and l.user_id = auth.uid())
);
drop policy if exists "custom_list_games update" on public.custom_list_games;
create policy "custom_list_games update" on public.custom_list_games for update using (
  exists (select 1 from public.custom_lists l where l.id = list_id and l.user_id = auth.uid())
);
drop policy if exists "custom_list_games delete" on public.custom_list_games;
create policy "custom_list_games delete" on public.custom_list_games for delete using (
  exists (select 1 from public.custom_lists l where l.id = list_id and l.user_id = auth.uid())
);

-- GAMEPLAY LOGS
drop policy if exists "gameplay_logs select" on public.gameplay_logs;
create policy "gameplay_logs select" on public.gameplay_logs for select using (
  user_id = auth.uid() or exists (select 1 from public.profiles p where p.id = user_id and p.is_public = true)
);
drop policy if exists "gameplay_logs insert" on public.gameplay_logs;
create policy "gameplay_logs insert" on public.gameplay_logs for insert with check (user_id = auth.uid());
drop policy if exists "gameplay_logs update" on public.gameplay_logs;
create policy "gameplay_logs update" on public.gameplay_logs for update using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "gameplay_logs delete" on public.gameplay_logs;
create policy "gameplay_logs delete" on public.gameplay_logs for delete using (user_id = auth.uid());

-- REPORTS / BLOCKS
drop policy if exists "reports insert" on public.reports;
create policy "reports insert" on public.reports for insert with check (reporter_id = auth.uid());
drop policy if exists "reports select" on public.reports;
create policy "reports select" on public.reports for select using (reporter_id = auth.uid());

drop policy if exists "blocked_users select" on public.blocked_users;
create policy "blocked_users select" on public.blocked_users for select using (blocker_id = auth.uid());
drop policy if exists "blocked_users insert" on public.blocked_users;
create policy "blocked_users insert" on public.blocked_users for insert with check (blocker_id = auth.uid());
drop policy if exists "blocked_users delete" on public.blocked_users;
create policy "blocked_users delete" on public.blocked_users for delete using (blocker_id = auth.uid());


-- Garante sala global do chat
insert into public.conversations (type)
select 'global'
where not exists (select 1 from public.conversations where type = 'global' and game_id is null);


-- Permissoes (necessario quando as tabelas sao recriadas)
grant usage on schema public to anon, authenticated, service_role;
grant all privileges on all tables in schema public to anon, authenticated, service_role;
grant all privileges on all functions in schema public to anon, authenticated, service_role;
grant all privileges on all sequences in schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
notify pgrst, 'reload schema';


-- =========================
-- -- ATIVIDADES (0003)
-- =========================
﻿-- 0003_activities.sql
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


commit;


