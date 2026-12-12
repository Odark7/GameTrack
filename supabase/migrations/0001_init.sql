-- GameTrack - Schema inicial
-- Execute no SQL Editor do Supabase (ou via supabase db push)
-- Extensões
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

-- updated_at automático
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
-- NOTIFICAÇÕES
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
  ('first_step', 'Primeiro Passo', 'Adicionou o primeiro jogo à biblioteca.', 'Footprints', 10),
  ('first_finish', 'Primeiro Final', 'Zerou o primeiro jogo.', 'Flag', 20),
  ('collector', 'Colecionador', 'Adicionou 20 jogos à biblioteca.', 'Library', 30),
  ('veteran', 'Veterano', 'Zerou 50 jogos.', 'Medal', 80),
  ('critic', 'Crítico', 'Publicou 10 avaliações.', 'PenLine', 30),
  ('social', 'Social', 'Adicionou 10 amigos.', 'Users', 30),
  ('explorer', 'Explorador', 'Jogou 5 gêneros diferentes.', 'Compass', 40)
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
-- DIÁRIO DE GAMEPLAY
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

-- Sala global padrão
insert into public.conversations (id, type)
values ('00000000-0000-0000-0000-000000000001', 'global')
on conflict (id) do nothing;
