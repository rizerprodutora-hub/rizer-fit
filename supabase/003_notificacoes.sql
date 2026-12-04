-- Rizer Fit · notificação no celular do profissional (web push).
-- A função "avisar" (supabase/functions/avisar) cria as chaves de envio sozinha na primeira vez
-- e guarda em push_cfg, que ninguém além dela (service role) consegue ler.

alter table public.eventos add column if not exists notificado boolean not null default false;
alter table public.mensagens add column if not exists notificado boolean not null default false;

create table if not exists public.push_cfg (
  id int primary key default 1 check (id = 1),
  publica text not null,
  privada text not null
);
alter table public.push_cfg enable row level security; -- sem regra nenhuma: só a função lê

create table if not exists public.push_subs (            -- cada celular/computador com notificação ligada
  endpoint text primary key,
  conta_id uuid not null references public.contas on delete cascade,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  sub jsonb not null,
  criado timestamptz not null default now()
);
create index if not exists push_subs_conta on public.push_subs (conta_id);
alter table public.push_subs enable row level security;
create policy push_subs_meus on public.push_subs for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and conta_id in (select public.minhas_contas()));

revoke all on public.push_cfg from anon, authenticated;
revoke all on public.push_subs from anon;
grant select, insert, update, delete on public.push_subs to authenticated;
