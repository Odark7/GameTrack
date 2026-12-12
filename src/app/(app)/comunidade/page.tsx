import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";
import { FeedClient, type FeedPost } from "./feed-client";

export const metadata: Metadata = { title: "Comunidade" };

export default async function ComunidadePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const supabase = await createClient();

  const { data: posts } = await supabase
    .from("posts")
    .select("id,content,created_at,type,user_id,profile:profiles(username,display_name,avatar_url),game:games(id,name)")
    .order("created_at", { ascending: false })
    .limit(30);

  const rows = (posts ?? []) as unknown as Array<Omit<FeedPost, "likes_count" | "comments_count" | "liked_by_me">>;
  const ids = rows.map((p) => p.id);

  let likedIds = new Set<string>();
  let likeCounts: Record<string, number> = {};
  let commentCounts: Record<string, number> = {};

  if (ids.length > 0) {
    const [{ data: likes }, { data: myLikes }, { data: comments }] = await Promise.all([
      supabase.from("post_likes").select("post_id").in("post_id", ids),
      supabase.from("post_likes").select("post_id").in("post_id", ids).eq("user_id", user.id),
      supabase.from("comments").select("post_id").in("post_id", ids),
    ]);
    for (const l of likes ?? []) likeCounts[(l as { post_id: string }).post_id] = (likeCounts[(l as { post_id: string }).post_id] ?? 0) + 1;
    for (const c of comments ?? []) commentCounts[(c as { post_id: string }).post_id] = (commentCounts[(c as { post_id: string }).post_id] ?? 0) + 1;
    likedIds = new Set((myLikes ?? []).map((l: any) => l.post_id));
  }

  const initialPosts: FeedPost[] = rows.map((p) => ({
    ...p,
    likes_count: likeCounts[p.id] ?? 0,
    comments_count: commentCounts[p.id] ?? 0,
    liked_by_me: likedIds.has(p.id),
  }));

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <p className="text-[11px] font-bold tracking-[0.22em] uppercase text-primary mb-2">GameTrack</p>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight display-title">COMUNIDADE</h1>
        <p className="mt-3 text-muted max-w-2xl">Feed com publicações da comunidade. Compartilhe o que você está jogando.</p>
      </div>
      <FeedClient initialPosts={initialPosts} currentUserId={user.id} />
    </div>
  );
}
