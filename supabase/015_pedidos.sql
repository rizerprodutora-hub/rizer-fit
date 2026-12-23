-- Rizer Fit · 015 (22/12/2026): o aluno aceita ou recusa o profissional dentro do app.
-- Antes: quem entrava com o e-mail cadastrado era ligado ao profissional na hora, sem perguntar (meus_planos).
-- Agora: o profissional cadastra nome + e-mail, o pedido aparece no app do aluno e só vira vínculo se ele aceitar.
-- Quem já está vinculado continua igual. Pode rodar mais de uma vez.

alter table public.alunos add column if not exists convite_recusado timestamptz;

-- ---------- 1) o painel grava a linha inteira do aluno: aqui o banco segura o que não é dele
-- (antes, um painel aberto podia devolver o código antigo do link por cima do novo e derrubar o acesso do aluno)
create or replace function public.protege_vinculo() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user <> 'authenticated' then return new; end if;   -- funções do banco rodam como dono e passam direto
  if tg_op = 'INSERT' then
    new.usuario_id := null; new.convite_recusado := null;
  else
    new.usuario_id := old.usuario_id;
    new.convite_recusado := case when lower(coalesce(new.email, '')) is distinct from lower(coalesce(old.email, '')) then null else old.convite_recusado end; -- e-mail corrigido = pedido novo
    if old.usuario_id is not null then new.token := old.token; end if;
  end if;
  return new;
end $$;
drop trigger if exists protege_vinculo on public.alunos;
create trigger protege_vinculo before insert or update on public.alunos for each row execute function public.protege_vinculo();
revoke execute on function public.protege_vinculo() from public, anon, authenticated;

-- ---------- 2) e-mail confirmado de quem está logado (vazio se não confirmou)
create or replace function public.meu_email() returns text
language sql stable security definer set search_path = '' as $$
  select lower(u.email) from auth.users u where u.id = auth.uid() and u.email_confirmed_at is not null
$$;
revoke execute on function public.meu_email() from public, anon, authenticated;

-- ---------- 3) planos que já são da pessoa (não liga mais ninguém sozinho)
create or replace function public.meus_planos()
returns table (token uuid, nome text, marca text, ate date, eu boolean)
language sql stable security definer set search_path = public as $$
  select a.token, a.nome, c.marca, a.ate, coalesce((a.plano ->> 'eu')::boolean, false)
  from alunos a join contas c on c.id = a.conta_id
  where auth.uid() is not null and (a.usuario_id = auth.uid()
     or (coalesce((a.plano ->> 'eu')::boolean, false) and a.conta_id in (select m.conta_id from membros m where m.user_id = auth.uid())))
  order by a.criado desc
$$;

-- ---------- 4) pedidos esperando resposta: só o e-mail convidado vê, e sem o código do plano
create or replace function public.meus_pedidos()
returns table (id uuid, marca text, contrato text, criado timestamptz)
language sql stable security definer set search_path = public as $$
  select a.id, c.marca, split_part(a.contrato, ':', 1), a.criado
  from alunos a join contas c on c.id = a.conta_id
  where a.usuario_id is null and a.convite_recusado is null and a.encerrado is null
    and a.email is not null and lower(a.email) = public.meu_email()
    and not coalesce((a.plano ->> 'eu')::boolean, false)
  order by a.criado desc limit 20
$$;

create or replace function public.pedido_responder(p_id uuid, p_aceita boolean) returns uuid
language plpgsql security definer set search_path = public as $$
declare a alunos;
begin
  if auth.uid() is null then raise exception 'entre com seu e-mail'; end if;
  select * into a from alunos where id = p_id and usuario_id is null and convite_recusado is null and encerrado is null
    and email is not null and lower(email) = public.meu_email() for update;
  if a.id is null then raise exception 'pedido não encontrado'; end if;
  if not coalesce(p_aceita, false) then
    update alunos set convite_recusado = now() where id = a.id;
    return null;
  end if;
  update alunos set usuario_id = auth.uid(), aceite = coalesce(aceite, now()) where id = a.id;
  insert into eventos (aluno_id, conta_id, tipo, dados) values (a.id, a.conta_id, 'acesso', jsonb_build_object('quando', (extract(epoch from now()) * 1000)::bigint));
  return a.token;   -- o link que o profissional já mandou continua valendo
end $$;

-- ---------- 5) o profissional pode pedir de novo, no máximo uma vez por dia depois da recusa
create or replace function public.pedido_refazer(p_aluno uuid) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  update alunos set convite_recusado = null
  where id = p_aluno and conta_id in (select minhas_contas()) and usuario_id is null and convite_recusado < now() - interval '1 day';
  return found;
end $$;

revoke execute on function public.meus_planos(), public.meus_pedidos(), public.pedido_responder(uuid, boolean), public.pedido_refazer(uuid) from public, anon;
grant execute on function public.meus_planos(), public.meus_pedidos(), public.pedido_responder(uuid, boolean), public.pedido_refazer(uuid) to authenticated;
