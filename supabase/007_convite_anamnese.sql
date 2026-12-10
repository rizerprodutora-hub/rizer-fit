-- Rizer Fit · 007 (09/12/2026): convite e anamnese, plano em preparação, acesso preso ao link,
-- histórico de treinos na nuvem, foto do aluno, link de inscrição do profissional e excluir conta.
-- Regra: o que o aluno escreve fica em colunas que o painel não sobrescreve (anamnese, foto_aluno, situacao).

-- ---------- alunos: situação, anamnese e foto que o próprio aluno coloca
alter table public.alunos add column if not exists situacao text not null default 'ativo';
alter table public.alunos alter column situacao set default 'convite';           -- quem já existia continua 'ativo'
alter table public.alunos drop constraint if exists alunos_situacao_check;
alter table public.alunos add constraint alunos_situacao_check check (situacao in ('convite', 'pedido', 'ativo'));
alter table public.alunos add column if not exists anamnese jsonb not null default '{}';
alter table public.alunos add column if not exists foto_aluno text check (foto_aluno is null or (foto_aluno like 'data:image/%' and length(foto_aluno) <= 80000));

-- eventos novos: anamnese respondida, pedido de inscrição, acesso salvo
alter table public.eventos drop constraint if exists eventos_tipo_check;
alter table public.eventos add constraint eventos_tipo_check check (tipo in ('treino', 'fora', 'peso', 'anamnese', 'pedido', 'acesso'));

-- ---------- contas: link de inscrição
alter table public.contas add column if not exists inscricao boolean not null default false;
alter table public.contas add column if not exists inscricao_max int not null default 10 check (inscricao_max between 1 and 100);

-- quem excluiu a conta (o aluno some, mas o profissional fica sabendo)
create table if not exists public.saidas (
  id bigint generated always as identity primary key,
  conta_id uuid not null references public.contas on delete cascade,
  nome text not null,
  criado timestamptz not null default now()
);
alter table public.saidas enable row level security;
drop policy if exists saidas_ver on public.saidas;
create policy saidas_ver on public.saidas for select to authenticated using (conta_id in (select public.minhas_contas()));
drop policy if exists saidas_apagar on public.saidas;
create policy saidas_apagar on public.saidas for delete to authenticated using (conta_id in (select public.minhas_contas()));
grant select, delete on public.saidas to authenticated;
grant all on public.saidas to service_role;

-- ---------- o app do aluno: plano + situação
create or replace function public.aluno_plano(p_token uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('nome', a.nome, 'ate', a.ate, 'plano', a.plano, 'aceite', a.aceite, 'marca', c.marca, 'whatsapp', c.whatsapp,
    'situacao', a.situacao, 'contrato', a.contrato, 'anamnese', a.anamnese <> '{}'::jsonb, 'vinculado', a.usuario_id is not null, 'foto', a.foto_aluno)
  from alunos a join contas c on c.id = a.conta_id
  where a.token = p_token
$$;

create or replace function public.aluno_anamnese(p_token uuid, p_dados jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare a alunos;
begin
  select * into a from alunos where token = p_token;
  if a.id is null then raise exception 'link inválido'; end if;
  if jsonb_typeof(p_dados) <> 'object' or pg_column_size(p_dados) > 12000 then raise exception 'dados grandes demais'; end if;
  update alunos set anamnese = anamnese || p_dados || jsonb_build_object('respondida', now()), aceite = coalesce(aceite, now()) where id = a.id;
  insert into eventos (aluno_id, conta_id, tipo, dados) values (a.id, a.conta_id, 'anamnese', jsonb_build_object('quando', (extract(epoch from now()) * 1000)::bigint));
end $$;

create or replace function public.aluno_treinos(p_token uuid) returns setof jsonb
language plpgsql stable security definer set search_path = public as $$
declare a alunos;
begin
  select * into a from alunos where token = p_token;
  if a.id is null then return; end if;
  return query select e.dados from eventos e where e.aluno_id = a.id and e.tipo = 'treino' order by e.criado desc limit 300;
end $$;

create or replace function public.aluno_foto(p_token uuid, p_foto text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_foto is not null and (p_foto not like 'data:image/%' or length(p_foto) > 80000) then raise exception 'foto grande demais'; end if;
  update alunos set foto_aluno = p_foto where token = p_token;
  if not found then raise exception 'link inválido'; end if;
end $$;

-- prende o link à conta (e-mail) do aluno e troca o código: o link antigo do WhatsApp para de abrir o plano
create or replace function public.aluno_vincular(p_token uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare a alunos; novo uuid := gen_random_uuid();
begin
  if auth.uid() is null then raise exception 'entre com seu e-mail'; end if;
  select * into a from alunos where token = p_token;
  if a.id is null then raise exception 'link inválido'; end if;
  if a.usuario_id is not null and a.usuario_id <> auth.uid() then raise exception 'este plano já está em outra conta'; end if;
  update alunos set usuario_id = auth.uid(), token = novo, email = coalesce(email, lower(auth.jwt() ->> 'email')), aceite = coalesce(aceite, now()) where id = a.id;
  insert into eventos (aluno_id, conta_id, tipo, dados) values (a.id, a.conta_id, 'acesso', jsonb_build_object('quando', (extract(epoch from now()) * 1000)::bigint));
  return novo;
end $$;

-- o aluno apaga o próprio cadastro (e o login, se não for usado em mais nada)
create or replace function public.aluno_excluir(p_token uuid) returns void
language plpgsql security definer set search_path = public, auth as $$
declare a alunos;
begin
  select * into a from alunos where token = p_token;
  if a.id is null then raise exception 'link inválido'; end if;
  if a.usuario_id is not null and a.usuario_id is distinct from auth.uid() then raise exception 'entre com seu e-mail para excluir'; end if;
  insert into saidas (conta_id, nome) values (a.conta_id, a.nome);
  delete from alunos where id = a.id;
  if a.usuario_id is not null and not exists (select 1 from alunos where usuario_id = a.usuario_id) and not exists (select 1 from membros where user_id = a.usuario_id) then
    delete from auth.users where id = a.usuario_id;
  end if;
end $$;

-- ---------- link de inscrição do profissional (aluno.html?p=<conta>)
create or replace function public.conta_publica(p_conta uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('marca', marca, 'inscricao', inscricao) from contas where id = p_conta
$$;

create or replace function public.inscrever(p_conta uuid, p_nome text, p_fone text, p_contrato text, p_site text default '') returns uuid
language plpgsql security definer set search_path = public as $$
declare c contas; t uuid; novo alunos;
begin
  select * into c from contas where id = p_conta;
  if c.id is null or not c.inscricao then raise exception 'inscrições fechadas'; end if;
  if coalesce(p_site, '') <> '' then raise exception 'inscrições fechadas'; end if;   -- campo escondido: só robô preenche
  if length(trim(coalesce(p_nome, ''))) not between 2 and 80 then raise exception 'confira o nome'; end if;
  if length(regexp_replace(coalesce(p_fone, ''), '\D', '', 'g')) not between 10 and 13 then raise exception 'confira o WhatsApp'; end if;
  if p_contrato not in ('combo', 'dieta', 'treino') then raise exception 'escolha o plano'; end if;
  if (select count(*) from alunos where conta_id = c.id and situacao = 'pedido' and criado > now() - interval '1 day') >= c.inscricao_max then
    raise exception 'muitos pedidos hoje, tente amanhã';
  end if;
  insert into alunos (conta_id, nome, fone, contrato, ate, status, situacao, aceite)   -- o aceite foi dado no formulário
    values (c.id, trim(p_nome), regexp_replace(p_fone, '\D', '', 'g'), p_contrato || ':mensal', current_date + 30, 'pix', 'pedido', now())
    returning * into novo;
  insert into eventos (aluno_id, conta_id, tipo, dados) values (novo.id, c.id, 'pedido', jsonb_build_object('quando', (extract(epoch from now()) * 1000)::bigint));
  return novo.token;
end $$;

-- o profissional apaga a própria conta, com todos os alunos
create or replace function public.conta_excluir() returns void
language plpgsql security definer set search_path = public, auth as $$
declare u uuid := auth.uid();
begin
  if u is null then raise exception 'entre primeiro'; end if;
  delete from contas where id in (select conta_id from membros where user_id = u and papel = 'dono');
  if not exists (select 1 from alunos where usuario_id = u) and not exists (select 1 from membros where user_id = u) then
    delete from auth.users where id = u;
  end if;
end $$;

grant execute on function public.aluno_plano(uuid), public.aluno_anamnese(uuid, jsonb), public.aluno_treinos(uuid), public.aluno_foto(uuid, text),
  public.aluno_excluir(uuid), public.conta_publica(uuid), public.inscrever(uuid, text, text, text, text) to anon, authenticated;
grant execute on function public.aluno_vincular(uuid), public.conta_excluir() to authenticated;
revoke execute on function public.aluno_vincular(uuid), public.conta_excluir() from public, anon;

alter publication supabase_realtime add table public.saidas;
