-- Rizer Fit · 008 (09/12/2026): lembretes com frases no celular do aluno (web push).
-- O aluno liga em Configurações > Lembretes. A função "avisar" (modo lembrete) escolhe a frase do momento.
-- Envio agendado (pg_cron) fica no 009, ligado só depois do ok do Raí.

create table if not exists public.aluno_push (              -- cada celular de aluno com lembrete ligado
  endpoint text primary key check (endpoint like 'https://%' and length(endpoint) < 1000),
  aluno_id uuid not null references public.alunos on delete cascade,
  sub jsonb not null check (pg_column_size(sub) < 4000),
  criado timestamptz not null default now(),
  ultimo timestamptz                                        -- último lembrete mandado (no máximo 1 por turno)
);
create index if not exists aluno_push_aluno on public.aluno_push (aluno_id);
alter table public.aluno_push enable row level security;    -- sem regra: só as funções abaixo e a "avisar" mexem
revoke all on public.aluno_push from anon, authenticated;
grant all on public.aluno_push to service_role;                -- a função "avisar" usa a chave de serviço

-- segredo que só o agendador conhece: impede que alguém dispare lembretes de fora
alter table public.push_cfg add column if not exists segredo text not null default md5(random()::text || clock_timestamp()::text) || md5(random()::text);

create or replace function public.aluno_push(p_token uuid, p_sub jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare a alunos; ep text := p_sub ->> 'endpoint';
begin
  select * into a from alunos where token = p_token;
  if a.id is null then raise exception 'link inválido'; end if;
  if ep is null or ep not like 'https://%' or length(ep) >= 1000 or pg_column_size(p_sub) >= 4000 or (p_sub -> 'keys' ->> 'p256dh') is null then raise exception 'inscrição inválida'; end if;
  if (select count(*) from aluno_push where aluno_id = a.id) >= 5 and not exists (select 1 from aluno_push where endpoint = ep) then
    delete from aluno_push where endpoint = (select endpoint from aluno_push where aluno_id = a.id order by criado limit 1);
  end if;
  insert into aluno_push (endpoint, aluno_id, sub) values (ep, a.id, p_sub)
    on conflict (endpoint) do update set aluno_id = excluded.aluno_id, sub = excluded.sub;
end $$;

create or replace function public.aluno_push_sair(p_token uuid, p_endpoint text) returns void
language sql security definer set search_path = public as $$
  delete from aluno_push where endpoint = p_endpoint and aluno_id = (select id from alunos where token = p_token)
$$;

grant execute on function public.aluno_push(uuid, jsonb), public.aluno_push_sair(uuid, text) to anon, authenticated;
