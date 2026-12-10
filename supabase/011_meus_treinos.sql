-- Rizer Fit · 011 (09/12/2026): treinos que o próprio aluno monta (academia nova, treino fora do plano).
-- Ficam ao lado do plano do profissional, sem mexer nele. O profissional vê os treinos feitos no histórico.
alter table public.alunos add column if not exists meus jsonb not null default '[]' check (jsonb_typeof(meus) = 'array' and pg_column_size(meus) < 30000);

-- p_meus nulo = só ler; com lista = salvar e devolver
create or replace function public.aluno_meus(p_token uuid, p_meus jsonb default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r jsonb;
begin
  if p_meus is not null then
    if jsonb_typeof(p_meus) <> 'array' or jsonb_array_length(p_meus) > 12 or pg_column_size(p_meus) >= 30000 then raise exception 'lista inválida'; end if;
    update alunos set meus = p_meus where token = p_token returning meus into r;
  else
    select meus into r from alunos where token = p_token;
  end if;
  if r is null then raise exception 'link inválido'; end if;
  return r;
end $$;
grant execute on function public.aluno_meus(uuid, jsonb) to anon, authenticated;
