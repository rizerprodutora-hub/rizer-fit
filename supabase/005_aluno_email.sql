-- Rizer Fit · 005: aluno entra com e-mail e acha o plano dele.
-- O profissional guarda o e-mail do aluno. Quando alguém entra (link no e-mail) com esse e-mail,
-- meus_planos() liga o aluno à conta dele e devolve os códigos (token) dos planos.
-- O app do aluno continua usando as mesmas funções por token (aluno_plano, aluno_registrar...).

alter table public.alunos add column if not exists email text check (email is null or length(email) between 3 and 200);
alter table public.alunos add column if not exists usuario_id uuid references auth.users (id) on delete set null;
create index if not exists alunos_email_idx on public.alunos (lower(email));
create index if not exists alunos_usuario_idx on public.alunos (usuario_id);

create or replace function public.meus_planos()
returns table (token uuid, nome text, marca text, ate date, eu boolean)
language plpgsql security definer set search_path = public as $$
declare em text := lower(coalesce(auth.jwt() ->> 'email', ''));
begin
  if auth.uid() is null then return; end if;
  update alunos a set usuario_id = auth.uid() where a.usuario_id is null and em <> '' and lower(a.email) = em;
  return query
    select a.token, a.nome, c.marca, a.ate, coalesce((a.plano ->> 'eu')::boolean, false)
    from alunos a join contas c on c.id = a.conta_id
    where a.usuario_id = auth.uid()
       or (coalesce((a.plano ->> 'eu')::boolean, false) and a.conta_id in (select m.conta_id from membros m where m.user_id = auth.uid())) -- plano que o profissional fez para ele mesmo
    order by a.criado desc;
end $$;

revoke all on function public.meus_planos() from public, anon;
grant execute on function public.meus_planos() to authenticated;
