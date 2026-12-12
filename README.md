# GameTrack

Rede social para gamers: acompanhe sua biblioteca, avalie jogos, registre o que zerou e interaja com a comunidade.

## Stack
- Next.js (App Router) + TypeScript
- Tailwind CSS
- Supabase (Auth + Postgres + RLS + Realtime)
- IGDB API (dados de jogos)

## Como rodar localmente

### 1) Instalar dependências
```bash
npm install
```

### 2) Configurar variáveis de ambiente
Copie `.env.example` para `.env.local` e preencha:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `IGDB_CLIENT_ID`
- `IGDB_CLIENT_SECRET`
- `NEXT_PUBLIC_APP_URL` (local: `http://localhost:3000`)

> Nunca commite o `.env.local`.

### 3) Configurar o banco no Supabase (1 vez)
No Supabase SQL Editor, execute o arquivo:
- `supabase/RESET_AND_SETUP.sql`

No Windows, você também pode dar dois cliques em:
- `CONFIGURAR_BANCO_SUPABASE.cmd` (copia o SQL e abre o SQL Editor do projeto)

Depois, em **Authentication > URL Configuration** configure:
- Site URL: `http://localhost:3000`
- Redirect URLs: `http://localhost:3000/auth/callback`

### 4) Rodar o projeto
```bash
npm run dev
```
Abra: http://localhost:3000

## Scripts
- `npm run dev` - ambiente de desenvolvimento
- `npm run build` - build de produção
- `npm run start` - roda o build
- `npm run lint` - lint

## Deploy (Vercel)
1. Suba este projeto para o GitHub.
2. Importe o repositório na Vercel.
3. Configure as mesmas variáveis de ambiente (`.env.example`).
4. Atualize no Supabase a URL do app e o callback da Vercel:
   - `https://SEU-DOMINIO.vercel.app`
   - `https://SEU-DOMINIO.vercel.app/auth/callback`

## Estrutura
- `src/app` - rotas (App Router), páginas e API routes
- `src/components` - componentes de UI
- `src/lib` - Supabase, IGDB, auth e utilitários
- `supabase/migrations` - migrations do banco
- `supabase/RESET_AND_SETUP.sql` - setup completo/idempotente do banco
