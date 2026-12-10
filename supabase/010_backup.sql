-- Rizer Fit · 010 (09/12/2026): backup automático.
-- 1) Toda vez que o plano de um aluno muda, a versão anterior fica guardada (até 20 por aluno; edições seguidas em 10 min contam como uma).
-- 2) Aluno apagado pelo profissional vai para a lixeira por 30 dias, com treinos, mensagens e pagamentos.
--    Quando o PRÓPRIO aluno exclui a conta dele, não fica cópia (direito dele pela LGPD).

create table if not exists public.backups (
  id bigint generated always as identity primary key,
  conta_id uuid not null,
  aluno_id uuid not null,
  nome text not null,
  motivo text not null check (motivo in ('plano', 'apagado')),
  dados jsonb not null,
  criado timestamptz not null default now()
);
create index if not exists backups_conta on public.backups (conta_id, criado desc);
create index if not exists backups_aluno on public.backups (aluno_id, criado desc);
alter table public.backups enable row level security;
drop policy if exists backups_ver on public.backups;
create policy backups_ver on public.backups for select to authenticated using (conta_id in (select public.minhas_contas()));
revoke all on public.backups from anon;
grant select on public.backups to authenticated;
grant all on public.backups to service_role;

create or replace function public.guarda_plano() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if old.plano is distinct from new.plano and old.plano <> '{}'::jsonb
     and not exists (select 1 from backups where aluno_id = old.id and motivo = 'plano' and criado > now() - interval '10 minutes') then
    insert into backups (conta_id, aluno_id, nome, motivo, dados) values (old.conta_id, old.id, old.nome, 'plano', jsonb_build_object('plano', old.plano));
    delete from backups where id in (select id from backups where aluno_id = old.id and motivo = 'plano' order by criado desc offset 20);
  end if;
  return new;
end $$;
drop trigger if exists guarda_plano on public.alunos;
create trigger guarda_plano before update of plano on public.alunos for each row execute function public.guarda_plano();

create or replace function public.guarda_apagado() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(current_setting('rizer.sem_backup', true), '') = 'on' then return old; end if;   -- o próprio aluno pediu para excluir
  if not exists (select 1 from contas where id = old.conta_id) then return old; end if;         -- a conta inteira foi excluída
  delete from backups where criado < now() - interval '30 days' and motivo = 'apagado';
  insert into backups (conta_id, aluno_id, nome, motivo, dados) values (old.conta_id, old.id, old.nome, 'apagado', jsonb_build_object(
    'aluno', to_jsonb(old),
    'eventos', coalesce((select jsonb_agg(to_jsonb(e) - 'id' order by e.criado) from (select * from eventos where aluno_id = old.id order by criado desc limit 1000) e), '[]'),
    'mensagens', coalesce((select jsonb_agg(to_jsonb(m) - 'id' order by m.criado) from mensagens m where m.aluno_id = old.id), '[]'),
    'pagamentos', coalesce((select jsonb_agg(to_jsonb(p) - 'id' order by p.criado) from pagamentos p where p.aluno_id = old.id), '[]')));
  return old;
end $$;
drop trigger if exists guarda_apagado on public.alunos;
create trigger guarda_apagado before delete on public.alunos for each row execute function public.guarda_apagado();

-- o próprio aluno excluindo: sem cópia
create or replace function public.aluno_excluir(p_token uuid) returns void
language plpgsql security definer set search_path = public, auth as $$
declare a alunos;
begin
  select * into a from alunos where token = p_token;
  if a.id is null then raise exception 'link inválido'; end if;
  if a.usuario_id is not null and a.usuario_id is distinct from auth.uid() then raise exception 'entre com seu e-mail para excluir'; end if;
  perform set_config('rizer.sem_backup', 'on', true);
  insert into saidas (conta_id, nome) values (a.conta_id, a.nome);
  delete from alunos where id = a.id;
  if a.usuario_id is not null and not exists (select 1 from alunos where usuario_id = a.usuario_id) and not exists (select 1 from membros where user_id = a.usuario_id) then
    delete from auth.users where id = a.usuario_id;
  end if;
end $$;

-- restaurar: volta o plano antigo (o atual vira backup) ou traz o aluno apagado de volta com o mesmo link
create or replace function public.backup_restaurar(p_id bigint) returns uuid
language plpgsql security definer set search_path = public as $$
declare b backups; r alunos;
begin
  select * into b from backups where id = p_id and conta_id in (select minhas_contas());
  if b.id is null then raise exception 'backup não encontrado'; end if;
  if b.motivo = 'plano' then
    if not exists (select 1 from alunos where id = b.aluno_id) then raise exception 'o aluno não existe mais: restaure ele pela lixeira primeiro'; end if;
    delete from backups where aluno_id = b.aluno_id and motivo = 'plano' and criado > now() - interval '10 minutes'; -- garante a cópia do plano atual
    update alunos set plano = b.dados -> 'plano', editado = now() where id = b.aluno_id;
  else
    if exists (select 1 from alunos where id = b.aluno_id) then raise exception 'este aluno já está de volta'; end if;
    r := jsonb_populate_record(null::alunos, b.dados -> 'aluno');
    if exists (select 1 from alunos where token = r.token) then r.token := gen_random_uuid(); end if;
    insert into alunos select r.*;
    insert into eventos (aluno_id, conta_id, tipo, dados, criado, notificado)
      select b.aluno_id, b.conta_id, x ->> 'tipo', x -> 'dados', (x ->> 'criado')::timestamptz, true from jsonb_array_elements(b.dados -> 'eventos') x;
    insert into mensagens (aluno_id, conta_id, de, txt, criado, notificado)
      select b.aluno_id, b.conta_id, x ->> 'de', x ->> 'txt', (x ->> 'criado')::timestamptz, true from jsonb_array_elements(b.dados -> 'mensagens') x;
    insert into pagamentos (aluno_id, conta_id, valor, ref, pago_em, criado)
      select b.aluno_id, b.conta_id, (x ->> 'valor')::numeric, x ->> 'ref', (x ->> 'pago_em')::date, (x ->> 'criado')::timestamptz from jsonb_array_elements(b.dados -> 'pagamentos') x;
    delete from backups where id = b.id;
  end if;
  return b.aluno_id;
end $$;
revoke all on function public.backup_restaurar(bigint) from anon, public;
grant execute on function public.backup_restaurar(bigint) to authenticated;
