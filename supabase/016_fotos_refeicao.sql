-- Rizer Fit · 016 (22/12/2026): foto que a própria pessoa coloca em cada refeição (no lugar da foto padrão).
-- Só ela (pelo código do plano) e o profissional dela veem. Só JPEG já reduzido pelo app, até 12 por pessoa.
create table if not exists public.fotos_refeicao (
  aluno_id uuid not null references public.alunos(id) on delete cascade,
  conta_id uuid not null references public.contas(id) on delete cascade,
  chave text not null check (length(chave) between 1 and 60),
  foto text not null check (length(foto) <= 120000 and foto ~ '^data:image/jpeg;base64,/9j/[A-Za-z0-9+/]+=*$'),
  quando timestamptz not null default now(),
  primary key (aluno_id, chave)
);
create index if not exists fotos_refeicao_conta on public.fotos_refeicao (conta_id);
alter table public.fotos_refeicao enable row level security;
revoke all on public.fotos_refeicao from anon, authenticated;
grant select, delete on public.fotos_refeicao to authenticated;
drop policy if exists fotos_ver on public.fotos_refeicao;
drop policy if exists fotos_tirar on public.fotos_refeicao;
create policy fotos_ver on public.fotos_refeicao for select to authenticated using (conta_id in (select public.minhas_contas()));
create policy fotos_tirar on public.fotos_refeicao for delete to authenticated using (conta_id in (select public.minhas_contas())); -- foto imprópria: o profissional tira

-- só o código = ler; chave + foto = salvar; chave sem foto = tirar. Devolve {chave: foto}
create or replace function public.aluno_fotos(p_token uuid, p_chave text default null, p_foto text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a alunos;
begin
  select * into a from alunos where token = p_token for update;
  if a.id is null then raise exception 'link inválido'; end if;
  if p_chave is not null and p_foto is null then
    delete from fotos_refeicao where aluno_id = a.id and chave = p_chave;
  elsif p_chave is not null then
    if not exists (select 1 from fotos_refeicao where aluno_id = a.id and chave = p_chave)
       and (select count(*) from fotos_refeicao where aluno_id = a.id) >= 12 then raise exception 'limite de fotos'; end if;
    insert into fotos_refeicao (aluno_id, conta_id, chave, foto) values (a.id, a.conta_id, p_chave, p_foto)
    on conflict (aluno_id, chave) do update set foto = excluded.foto, quando = now();
  end if;
  return coalesce((select jsonb_object_agg(f.chave, f.foto) from fotos_refeicao f where f.aluno_id = a.id), '{}'::jsonb);
end $$;
revoke execute on function public.aluno_fotos(uuid, text, text) from public;
grant execute on function public.aluno_fotos(uuid, text, text) to anon, authenticated;
