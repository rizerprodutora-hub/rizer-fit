-- Rizer Fit · banco no Supabase (plano grátis, região São Paulo)
-- Um projeto para todos os clientes. Cada profissional (ou equipe) é uma "conta".
-- O profissional entra com e-mail; o aluno NÃO tem login: usa o código secreto (token) do link dele,
-- e só fala com o banco pelas funções aluno_* lá embaixo (nunca lê nem grava tabela direto).

create extension if not exists pgcrypto;

-- ---------- tabelas ----------
create table public.contas (
  id uuid primary key default gen_random_uuid(),
  marca text not null check (length(marca) between 1 and 80),
  criado timestamptz not null default now()
);

create table public.membros (
  conta_id uuid not null references public.contas on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  papel text not null default 'dono' check (papel in ('dono', 'equipe')),
  primary key (conta_id, user_id)
);

create table public.alunos (
  id uuid primary key default gen_random_uuid(),
  conta_id uuid not null references public.contas on delete cascade,
  nome text not null check (length(nome) between 1 and 120),
  fone text,
  contrato text not null default 'combo:mensal',
  ate date not null,
  status text not null default 'pix' check (status in ('ok', 'pix')),
  plano jsonb not null default '{}',
  ficha jsonb not null default '{}',
  foto text,                                   -- foto pequena (240 px) em data URL
  token uuid not null unique default gen_random_uuid(), -- vai no link do aluno
  aceite timestamptz,                          -- aceite LGPD no primeiro acesso
  criado timestamptz not null default now(),
  editado timestamptz not null default now()
);

create table public.eventos (                  -- o que o aluno faz: treino, refeição fora do plano, peso
  id bigint generated always as identity primary key,
  aluno_id uuid not null references public.alunos on delete cascade,
  conta_id uuid not null references public.contas on delete cascade,
  tipo text not null check (tipo in ('treino', 'fora', 'peso')),
  dados jsonb not null default '{}',
  criado timestamptz not null default now()
);

create table public.mensagens (                -- feedback do aluno e resposta do profissional
  id bigint generated always as identity primary key,
  aluno_id uuid not null references public.alunos on delete cascade,
  conta_id uuid not null references public.contas on delete cascade,
  de text not null check (de in ('aluno', 'pro')),
  txt text not null check (length(txt) between 1 and 2000),
  criado timestamptz not null default now()
);

create table public.pagamentos (
  id bigint generated always as identity primary key,
  aluno_id uuid not null references public.alunos on delete cascade,
  conta_id uuid not null references public.contas on delete cascade,
  valor numeric(10, 2) not null check (valor >= 0),
  ref text,
  pago_em date not null default current_date,
  criado timestamptz not null default now()
);

create index on public.membros (user_id);
create index on public.alunos (conta_id);
create index on public.eventos (conta_id, criado desc);
create index on public.eventos (aluno_id, criado desc);
create index on public.mensagens (aluno_id, criado);
create index on public.mensagens (conta_id, criado desc);
create index on public.pagamentos (conta_id, pago_em desc);

create or replace function public.tocar_editado() returns trigger language plpgsql as $$
begin new.editado := now(); return new; end $$;
create trigger alunos_editado before update on public.alunos for each row execute function public.tocar_editado();

-- ---------- segurança: cada profissional só vê a própria conta ----------
create or replace function public.minhas_contas() returns setof uuid
language sql stable security definer set search_path = public as $$
  select conta_id from membros where user_id = auth.uid()
$$;

alter table public.contas enable row level security;
alter table public.membros enable row level security;
alter table public.alunos enable row level security;
alter table public.eventos enable row level security;
alter table public.mensagens enable row level security;
alter table public.pagamentos enable row level security;

create policy contas_ver on public.contas for select to authenticated using (id in (select public.minhas_contas()));
create policy contas_mudar on public.contas for update to authenticated using (id in (select public.minhas_contas()));
create policy membros_ver on public.membros for select to authenticated using (conta_id in (select public.minhas_contas()));

create policy alunos_tudo on public.alunos for all to authenticated
  using (conta_id in (select public.minhas_contas())) with check (conta_id in (select public.minhas_contas()));
create policy eventos_tudo on public.eventos for all to authenticated
  using (conta_id in (select public.minhas_contas())) with check (conta_id in (select public.minhas_contas()));
create policy mensagens_tudo on public.mensagens for all to authenticated
  using (conta_id in (select public.minhas_contas())) with check (conta_id in (select public.minhas_contas()) and de = 'pro');
create policy pagamentos_tudo on public.pagamentos for all to authenticated
  using (conta_id in (select public.minhas_contas())) with check (conta_id in (select public.minhas_contas()));

-- primeiro acesso do profissional: cria a conta e vira dono dela
create or replace function public.criar_conta(p_marca text) returns uuid
language plpgsql security definer set search_path = public as $$
declare c uuid;
begin
  if auth.uid() is null then raise exception 'precisa entrar'; end if;
  select conta_id into c from membros where user_id = auth.uid() limit 1;
  if c is not null then return c; end if;
  insert into contas (marca) values (p_marca) returning id into c;
  insert into membros (conta_id, user_id, papel) values (c, auth.uid(), 'dono');
  return c;
end $$;

-- link vazou: gera código novo (o link antigo para de funcionar)
create or replace function public.trocar_token(p_aluno uuid) returns uuid
language sql security definer set search_path = public as $$
  update alunos set token = gen_random_uuid()
  where id = p_aluno and conta_id in (select minhas_contas())
  returning token
$$;

-- ---------- o que o app do aluno pode fazer (só com o código do link) ----------
create or replace function public.aluno_plano(p_token uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('nome', a.nome, 'ate', a.ate, 'plano', a.plano, 'aceite', a.aceite, 'marca', c.marca)
  from alunos a join contas c on c.id = a.conta_id
  where a.token = p_token
$$;

create or replace function public.aluno_aceitar(p_token uuid) returns void
language sql security definer set search_path = public as $$
  update alunos set aceite = coalesce(aceite, now()) where token = p_token
$$;

create or replace function public.aluno_registrar(p_token uuid, p_tipo text, p_dados jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare a alunos;
begin
  select * into a from alunos where token = p_token;
  if a.id is null then raise exception 'link inválido'; end if;
  if p_tipo not in ('treino', 'fora', 'peso') then raise exception 'tipo inválido'; end if;
  if pg_column_size(p_dados) > 8000 then raise exception 'dados grandes demais'; end if;
  if (select count(*) from eventos where aluno_id = a.id and criado > now() - interval '1 hour') >= 60 then
    raise exception 'muitos registros, tente mais tarde';
  end if;
  insert into eventos (aluno_id, conta_id, tipo, dados) values (a.id, a.conta_id, p_tipo, coalesce(p_dados, '{}'));
end $$;

create or replace function public.aluno_mensagem(p_token uuid, p_txt text) returns void
language plpgsql security definer set search_path = public as $$
declare a alunos;
begin
  select * into a from alunos where token = p_token;
  if a.id is null then raise exception 'link inválido'; end if;
  if (select count(*) from mensagens where aluno_id = a.id and de = 'aluno' and criado > now() - interval '1 hour') >= 20 then
    raise exception 'muitas mensagens, tente mais tarde';
  end if;
  insert into mensagens (aluno_id, conta_id, de, txt) values (a.id, a.conta_id, 'aluno', left(trim(p_txt), 2000));
end $$;

create or replace function public.aluno_mensagens(p_token uuid)
returns table (de text, txt text, criado timestamptz)
language sql stable security definer set search_path = public as $$
  select m.de, m.txt, m.criado from mensagens m join alunos a on a.id = m.aluno_id
  where a.token = p_token order by m.criado desc limit 50
$$;

-- acesso às tabelas: só o profissional logado (as regras acima filtram a conta); o aluno (anon) não lê tabela nenhuma
revoke all on all tables in schema public from anon;
grant select, insert, update, delete on public.alunos, public.eventos, public.mensagens, public.pagamentos to authenticated;
grant select, update on public.contas to authenticated;
grant select on public.membros to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- quem pode chamar cada função
revoke execute on all functions in schema public from public;
grant execute on function public.minhas_contas(), public.criar_conta(text), public.trocar_token(uuid) to authenticated;
grant execute on function public.aluno_plano(uuid), public.aluno_aceitar(uuid), public.aluno_registrar(uuid, text, jsonb),
  public.aluno_mensagem(uuid, text), public.aluno_mensagens(uuid) to anon, authenticated;

-- avisos em tempo real no painel
alter publication supabase_realtime add table public.eventos, public.mensagens;
