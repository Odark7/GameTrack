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

-- GAMES (cache público de leitura; escrita autenticada via app)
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
