export type GameStatus = 'playing' | 'completed' | 'dropped' | 'want_to_play';

export interface Profile {
  id: string;
  username: string | null;
  display_name: string | null;
  bio: string | null;
  avatar_url: string | null;
  banner_url: string | null;
  favorite_platforms: string[] | null;
  favorite_game_ids: number[] | null;
  is_public: boolean;
  library_public: boolean;
  profile_completed: boolean;
  created_at: string;
  updated_at: string;
}

export interface Game {
  id: number;
  slug: string | null;
  name: string;
  summary: string | null;
  cover_url: string | null;
  cover_thumb_url: string | null;
  first_release_date: string | null;
  genres: string[] | null;
  platforms: string[] | null;
  developer: string | null;
  publisher: string | null;
  rating: number | null;
  rating_count: number | null;
  igdb_url: string | null;
  website_url: string | null;
  raw?: unknown;
  updated_at: string;
  created_at: string;
}

export interface UserGame {
  id: string;
  user_id: string;
  game_id: number;
  status: GameStatus;
  rating: number | null;
  review: string | null;
  hours_played: number | null;
  platform: string | null;
  difficulty: string | null;
  started_at: string | null;
  finished_at: string | null;
  is_favorite: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
  game?: Game;
}

export interface Post {
  id: string;
  user_id: string;
  content: string | null;
  image_url: string | null;
  game_id: number | null;
  type: 'post' | 'review' | 'achievement' | 'activity';
  visibility: 'public' | 'friends';
  created_at: string;
  updated_at: string;
  profile?: Profile;
  game?: Game;
  likes_count?: number;
  comments_count?: number;
  liked_by_me?: boolean;
}

export interface Comment {
  id: string;
  post_id: string;
  user_id: string;
  content: string;
  created_at: string;
  profile?: Profile;
}

export interface FriendRequest {
  id: string;
  sender_id: string;
  receiver_id: string;
  status: 'pending' | 'accepted' | 'declined';
  created_at: string;
  sender?: Profile;
  receiver?: Profile;
}

export interface Friendship {
  id: string;
  user_a: string;
  user_b: string;
  created_at: string;
  friend?: Profile;
}

export interface Notification {
  id: string;
  user_id: string;
  actor_id: string | null;
  type: string;
  title: string;
  body: string | null;
  data: Record<string, unknown> | null;
  read: boolean;
  created_at: string;
  actor?: Profile;
}

export interface Achievement {
  key: string;
  name: string;
  description: string;
  icon: string;
  points: number;
}

export interface UserAchievement {
  user_id: string;
  achievement_key: string;
  unlocked_at: string;
  achievement?: Achievement;
}

export interface CustomList {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  is_public: boolean;
  created_at: string;
  updated_at: string;
  items_count?: number;
}

export interface GameplayLog {
  id: string;
  user_id: string;
  game_id: number | null;
  title: string | null;
  content: string;
  image_url: string | null;
  played_at: string;
  created_at: string;
  game?: Game;
}

export interface Message {
  id: string;
  conversation_id: string;
  user_id: string;
  content: string;
  created_at: string;
  profile?: Profile;
}

export interface Conversation {
  id: string;
  type: 'global' | 'game' | 'direct';
  game_id: number | null;
  created_by: string | null;
  created_at: string;
  game?: Game;
  members?: Profile[];
  last_message?: Message;
}
