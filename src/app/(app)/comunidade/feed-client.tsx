"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { formatRelative } from "@/lib/utils";
import { Heart, MessageCircle, Send, Gamepad2 } from "lucide-react";

export type FeedPost = {
  id: string;
  content: string | null;
  created_at: string;
  type: string;
  user_id: string;
  profile?: { username: string | null; display_name: string | null; avatar_url: string | null } | null;
  game?: { id: number; name: string } | null;
  likes_count: number;
  comments_count: number;
  liked_by_me: boolean;
};

export function FeedClient({ initialPosts, currentUserId }: { initialPosts: FeedPost[]; currentUserId: string }) {
  const [posts, setPosts] = useState<FeedPost[]>(initialPosts);
  const [content, setContent] = useState("");
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const text = content.trim();
    if (!text) return;
    setPosting(true);
    setError(null);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("posts")
        .insert({ user_id: currentUserId, content: text, type: "post", visibility: "public" })
        .select("id,content,created_at,type,user_id")
        .single();
      if (error) throw error;

      const { data: profile } = await supabase
        .from("profiles")
        .select("username,display_name,avatar_url")
        .eq("id", currentUserId)
        .maybeSingle();

      const newPost: FeedPost = {
        id: data.id,
        content: data.content,
        created_at: data.created_at,
        type: data.type,
        user_id: data.user_id,
        profile: profile ?? null,
        game: null,
        likes_count: 0,
        comments_count: 0,
        liked_by_me: false,
      };
      setPosts((p) => [newPost, ...p]);
      setContent("");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Erro ao publicar.");
    } finally {
      setPosting(false);
    }
  }

  async function toggleLike(postId: string) {
    const post = posts.find((p) => p.id === postId);
    if (!post) return;
    const supabase = createClient();
    setPosts((prev) => prev.map((p) => p.id === postId ? { ...p, liked_by_me: !p.liked_by_me, likes_count: p.likes_count + (p.liked_by_me ? -1 : 1) } : p));
    if (post.liked_by_me) {
      const { error } = await supabase.from("post_likes").delete().eq("post_id", postId).eq("user_id", currentUserId);
      if (error) setPosts((prev) => prev.map((p) => p.id === postId ? { ...p, liked_by_me: true, likes_count: p.likes_count + 1 } : p));
    } else {
      const { error } = await supabase.from("post_likes").insert({ post_id: postId, user_id: currentUserId });
      if (error) setPosts((prev) => prev.map((p) => p.id === postId ? { ...p, liked_by_me: false, likes_count: Math.max(0, p.likes_count - 1) } : p));
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={submit} className="card p-5 space-y-4">
        <div className="flex items-start gap-3">
          <div className="mt-1 h-9 w-9 shrink-0 bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
            <Send size={16} />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-foreground">Compartilhe algo com a comunidade</p>
            <p className="text-xs text-muted mt-0.5">O que você está jogando, zerando ou achando de um jogo?</p>
          </div>
        </div>
        <Textarea value={content} onChange={(e) => setContent(e.target.value)} placeholder="Escreva sua publicação..." maxLength={1000} />
        {error && <p className="text-sm text-[#ff8a93]">{error}</p>}
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-muted-foreground">{content.length}/1000</span>
          <Button type="submit" loading={posting} disabled={!content.trim()}>Publicar</Button>
        </div>
      </form>

      <div className="space-y-4">
        {posts.length === 0 ? (
          <div className="card p-10 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center border border-primary/20 bg-primary/8 text-primary">
              <MessageCircle size={24} />
            </div>
            <h2 className="font-bold display-title text-xl">Nenhuma publicação ainda</h2>
            <p className="mt-2 text-sm text-muted">Seja o primeiro a publicar algo para a comunidade.</p>
          </div>
        ) : posts.map((post) => (
          <article key={post.id} className="card p-5">
            <div className="flex items-start gap-3">
              <Avatar src={post.profile?.avatar_url} name={post.profile?.display_name || post.profile?.username} size={40} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <Link href={post.profile?.username ? `/perfil/${post.profile.username}` : "#"} className="font-semibold text-foreground hover:text-primary transition-colors">
                    {post.profile?.display_name || post.profile?.username || "Jogador"}
                  </Link>
                  {post.profile?.username && <span className="text-xs text-muted-foreground">@{post.profile.username}</span>}
                  <span className="text-xs text-muted-foreground">· {formatRelative(post.created_at)}</span>
                </div>
                {post.game?.name && (
                  <Link href={`/jogos/${post.game.id}`} className="mt-1 inline-flex items-center gap-1.5 text-xs text-primary hover:text-primary-hover">
                    <Gamepad2 size={12} /> {post.game.name}
                  </Link>
                )}
                {post.content && <p className="mt-3 text-sm text-[#d8dbe2] whitespace-pre-wrap leading-relaxed">{post.content}</p>}
                <div className="mt-4 flex items-center gap-4">
                  <button onClick={() => toggleLike(post.id)} className={`inline-flex items-center gap-2 text-sm transition-colors ${post.liked_by_me ? "text-primary" : "text-muted hover:text-primary"}`}>
                    <Heart size={16} className={post.liked_by_me ? "fill-current" : ""} />
                    <span>{post.likes_count}</span>
                  </button>
                  <span className="inline-flex items-center gap-2 text-sm text-muted">
                    <MessageCircle size={16} />
                    <span>{post.comments_count}</span>
                  </span>
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
