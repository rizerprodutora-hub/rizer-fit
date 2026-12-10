-- Rizer Fit · 012 (10/12/2026): "Meu profissional" no app do aluno.
-- O aluno vê quem acompanha a conta, a linha do tempo (começo, versões do plano, treinos por mês, outros profissionais),
-- pode encerrar o acompanhamento (o profissional para de mexer no plano; nada é apagado) e retomar quando quiser.
alter table public.alunos add column if not exists encerrado timestamptz;

-- com o acompanhamento encerrado, o plano fica congelado (o histórico continua do aluno)
create or replace function public.trava_encerrado() returns trigger language plpgsql as $$
begin
  if old.encerrado is not null and new.encerrado is not null and new.plano is distinct from old.plano then
    raise exception 'O aluno encerrou o acompanhamento. O plano não pode ser alterado.';
  end if;
  return new;
end $$;
drop trigger if exists trava_encerrado on public.alunos;
create trigger trava_encerrado before update of plano on public.alunos for each row execute function public.trava_encerrado();

create or replace function public.aluno_perfil(p_token uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare a alunos; c contas; linha jsonb; outros jsonb;
begin
  select * into a from alunos where token = p_token;
  if a.id is null then raise exception 'link inválido'; end if;
  select * into c from contas where id = a.conta_id;
  select coalesce(jsonb_agg(x order by x->>'quando' desc), '[]') into linha from (
    select jsonb_build_object('quando', a.criado, 'tipo', 'inicio', 'txt', 'Começou com ' || c.marca) x
    union all select jsonb_build_object('quando', b.criado, 'tipo', 'plano', 'txt', 'Plano atualizado pela equipe') from backups b where b.aluno_id = a.id and b.motivo = 'plano'
    union all select jsonb_build_object('quando', max(e.criado), 'tipo', 'treinos', 'txt', count(*) || case when count(*) = 1 then ' treino em ' else ' treinos em ' end || to_char(date_trunc('month', e.criado), 'MM/YYYY'))
      from eventos e where e.aluno_id = a.id and e.tipo = 'treino' group by date_trunc('month', e.criado)
    union all select jsonb_build_object('quando', a.encerrado, 'tipo', 'encerrou', 'txt', 'Você encerrou o acompanhamento') where a.encerrado is not null
  ) t;
  select coalesce(jsonb_agg(jsonb_build_object('token', o.token, 'marca', oc.marca, 'desde', o.criado, 'encerrado', o.encerrado) order by o.criado desc), '[]') into outros
    from alunos o join contas oc on oc.id = o.conta_id where a.usuario_id is not null and o.usuario_id = a.usuario_id and o.id <> a.id;
  return jsonb_build_object('marca', c.marca, 'whatsapp', c.whatsapp, 'desde', a.criado, 'editado', a.editado, 'encerrado', a.encerrado,
    'email', a.email, 'linha', linha, 'outros', outros);
end $$;

create or replace function public.aluno_encerrar(p_token uuid, p_sim boolean) returns timestamptz
language plpgsql security definer set search_path = public as $$
declare r timestamptz;
begin
  update alunos set encerrado = case when p_sim then coalesce(encerrado, now()) else null end where token = p_token returning encerrado into r;
  if not found then raise exception 'link inválido'; end if;
  return r;
end $$;
grant execute on function public.aluno_perfil(uuid), public.aluno_encerrar(uuid, boolean) to anon, authenticated;
