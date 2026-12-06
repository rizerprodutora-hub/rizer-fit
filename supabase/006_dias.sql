-- Rizer Fit · 006: o dia do aluno na nuvem (refeições marcadas, água, meta de água, suplementos).
-- Uma linha por aluno por dia. O app grava pelo código (token); o painel lê pela conta.
-- Serve também para o aluno não perder o histórico ao trocar de celular ou receber link novo.

create table if not exists public.dias (
  aluno_id uuid not null references public.alunos on delete cascade,
  conta_id uuid not null references public.contas on delete cascade,
  dia date not null,
  dados jsonb not null default '{}',
  editado timestamptz not null default now(),
  primary key (aluno_id, dia)
);
create index if not exists dias_conta_idx on public.dias (conta_id, dia desc);
alter table public.dias enable row level security;
drop policy if exists dias_ler on public.dias;
create policy dias_ler on public.dias for select to authenticated using (conta_id in (select public.minhas_contas()));
grant select on public.dias to authenticated;
grant all on public.dias to service_role;

create or replace function public.aluno_dia(p_token uuid, p_dia date, p_dados jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare a alunos;
begin
  select * into a from alunos where token = p_token;
  if a.id is null then raise exception 'link inválido'; end if;
  if p_dia < current_date - 7 or p_dia > current_date + 1 then raise exception 'dia fora do período'; end if;
  if pg_column_size(p_dados) > 4000 then raise exception 'dados grandes demais'; end if;
  insert into dias (aluno_id, conta_id, dia, dados) values (a.id, a.conta_id, p_dia, coalesce(p_dados, '{}'))
  on conflict (aluno_id, dia) do update set dados = excluded.dados, editado = now();
end $$;

create or replace function public.aluno_dias(p_token uuid) returns table (dia date, dados jsonb)
language sql security definer set search_path = public as $$
  select d.dia, d.dados from dias d join alunos a on a.id = d.aluno_id
  where a.token = p_token and d.dia >= current_date - 60 order by d.dia;
$$;

revoke all on function public.aluno_dia(uuid, date, jsonb) from public;
revoke all on function public.aluno_dias(uuid) from public;
grant execute on function public.aluno_dia(uuid, date, jsonb) to anon, authenticated;
grant execute on function public.aluno_dias(uuid) to anon, authenticated;
