"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";

export async function sendFriendRequest(receiverId: string) {
  const user = await getCurrentUser();
  if (!user) return { error: "Não autenticado." };
  if (receiverId === user.id) return { error: "Você não pode adicionar a si mesmo." };
  const supabase = await createClient();

  const [a, b] = [user.id, receiverId].sort();
  const { data: existingFriend } = await supabase.from("friendships").select("id").eq("user_a", a).eq("user_b", b).maybeSingle();
  if (existingFriend) return { error: "Vocês já são amigos." };

  const { data: existingReq } = await supabase
    .from("friend_requests")
    .select("id,sender_id,receiver_id,status")
    .or(`and(sender_id.eq.${user.id},receiver_id.eq.${receiverId}),and(sender_id.eq.${receiverId},receiver_id.eq.${user.id})`)
    .maybeSingle();

  if (existingReq) {
    if (existingReq.status === "pending") {
      // if they sent to me, accept
      if (existingReq.receiver_id === user.id) {
        return acceptFriendRequest(existingReq.id, existingReq.sender_id);
      }
      return { error: "Solicitação já enviada." };
    }
  }

  const { error } = await supabase.from("friend_requests").insert({ sender_id: user.id, receiver_id: receiverId, status: "pending" });
  if (error) return { error: error.message };
  await supabase.from("notifications").insert({ user_id: receiverId, actor_id: user.id, type: "friend_request", data: {} });
  revalidatePath("/amigos");
  return { ok: true };
}

export async function acceptFriendRequest(requestId: string, senderId: string) {
  const user = await getCurrentUser();
  if (!user) return { error: "Não autenticado." };
  const supabase = await createClient();
  const { error } = await supabase.from("friend_requests").update({ status: "accepted" }).eq("id", requestId).eq("receiver_id", user.id);
  if (error) return { error: error.message };
  const [a, b] = [user.id, senderId].sort();
  const { error: fErr } = await supabase.from("friendships").insert({ user_a: a, user_b: b });
  if (fErr && !fErr.message.toLowerCase().includes("duplicate")) return { error: fErr.message };
  await supabase.from("notifications").insert({ user_id: senderId, actor_id: user.id, type: "friend_accept", data: {} });
  revalidatePath("/amigos");
  return { ok: true };
}

export async function declineFriendRequest(requestId: string) {
  const user = await getCurrentUser();
  if (!user) return { error: "Não autenticado." };
  const supabase = await createClient();
  const { error } = await supabase.from("friend_requests").update({ status: "declined" }).eq("id", requestId).eq("receiver_id", user.id);
  if (error) return { error: error.message };
  revalidatePath("/amigos");
  return { ok: true };
}

export async function removeFriend(friendshipId: string) {
  const user = await getCurrentUser();
  if (!user) return { error: "Não autenticado." };
  const supabase = await createClient();
  const { error } = await supabase.from("friendships").delete().eq("id", friendshipId);
  if (error) return { error: error.message };
  revalidatePath("/amigos");
  return { ok: true };
}
