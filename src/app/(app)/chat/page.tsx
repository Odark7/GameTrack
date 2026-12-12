import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";
import { ChatRoom } from "./chat-room";
import { CopySqlButton } from "./copy-sql";
import fs from "fs";
import path from "path";

export const metadata: Metadata = { title: "Chat global" };

function getSetupSql() {
  try {
    const p = path.join(process.cwd(), "supabase", "RESET_AND_SETUP.sql");
    return fs.readFileSync(p, "utf8");
  } catch {
    return `-- Abra o arquivo supabase/RESET_AND_SETUP.sql na pasta do projeto e cole aqui.`;
  }
}

export default async function ChatGlobalPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const supabase = await createClient();

  // ensure global conversation exists
  let { data: conv } = await supabase.from("conversations").select("id").eq("type", "global").is("game_id", null).limit(1).maybeSingle();
  if (!conv) {
    const { data: created, error: createErr } = await supabase.from("conversations").insert({ type: "global" }).select("id").single();
    if (!createErr) conv = created;
  }

  // fallback: se a policy de insert bloqueou e não existe sala, tenta pegar qualquer global existente
  if (!conv) {
    const { data: existing } = await supabase.from("conversations").select("id").eq("type", "global").limit(1).maybeSingle();
    conv = existing;
  }

  const conversationId = conv?.id as string | undefined;
  if (!conversationId) {
    const sql = getSetupSql();
    return (
      <div className="card p-6 max-w-3xl space-y-4">
        <p className="font-semibold text-foreground">Banco do Supabase ainda não foi configurado (1 vez só)</p>
        <p className="text-sm text-muted">
          Eu não consigo clicar no painel do Supabase por você, então falta só você rodar o SQL uma vez. Depois disso, tudo passa a funcionar.
        </p>

        <div className="border border-primary/20 bg-primary/5 p-4 space-y-2">
          <p className="font-semibold text-primary">Jeito mais fácil (Windows)</p>
          <ol className="text-sm text-[#d7dbe0] space-y-1 list-decimal list-inside">
            <li>Abra a pasta do projeto: <code className="text-primary">F:\Documentos\Projeto Padrão\gametrack</code></li>
            <li>Dê dois cliques em <b>CONFIGURAR_BANCO_SUPABASE.cmd</b></li>
            <li>Ele vai copiar o SQL e abrir o Supabase no lugar certo.</li>
            <li>No Supabase, faça login (se pedir), apague o texto do editor, cole com <b>Ctrl+V</b> e clique em <b>Run</b>.</li>
            <li>Quando aparecer <b>Success</b>, volte aqui e aperte <b>Ctrl+F5</b>.</li>
          </ol>
        </div>

        <div className="space-y-2">
          <p className="text-sm text-[#d7dbe0]">Se preferir manual: abra o SQL Editor do projeto e cole o SQL completo.</p>
          <div className="flex flex-wrap items-center gap-3">
            <a className="inline-flex items-center justify-center px-4 py-2 text-sm font-semibold border border-border bg-surface-elevated hover:bg-[#20232b] [clip-path:polygon(10px_0,100%_0,100%_calc(100%-10px),calc(100%-10px)_100%,0_100%,0_10px)]" href="https://supabase.com/dashboard/project/vqoupqxjydvhcixmblzx/sql/new" target="_blank" rel="noreferrer">Abrir SQL Editor do Supabase</a>
            <CopySqlButton sql={sql} />
          </div>
          <p className="text-xs text-muted-foreground">Arquivo local: <code>supabase/RESET_AND_SETUP.sql</code> (já copiado para sua área de transferência quando eu te respondi).</p>
        </div>

        <details className="border border-border bg-[#0b0c10]">
          <summary className="cursor-pointer px-3 py-2 text-sm text-[#d7dbe0]">Ver SQL (completo)</summary>
          <pre className="p-3 text-xs overflow-x-auto whitespace-pre-wrap max-h-72 overflow-y-auto border-t border-border">{sql}</pre>
        </details>
      </div>
    );
  }

  // ensure membership (best effort)
  await supabase.from("conversation_members").upsert({ conversation_id: conversationId, user_id: user.id }, { onConflict: "conversation_id,user_id" });

  const { data: messages } = await supabase
    .from("messages")
    .select("id,content,created_at,user_id,profile:profiles(username,display_name,avatar_url)")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: false })
    .limit(50);

  const initial = ((messages ?? []) as any[]).reverse();

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] font-bold tracking-[0.22em] uppercase text-primary mb-2">GameTrack</p>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight display-title">CHAT GLOBAL</h1>
        <p className="mt-3 text-muted max-w-2xl">Sala pública para conversar com toda a comunidade.</p>
      </div>
      <ChatRoom conversationId={conversationId} currentUserId={user.id} initialMessages={initial} />
    </div>
  );
}
