-- Rizer Fit · 013 (10/12/2026): lembrete na hora da refeição e do treino, parabéns de manhã e aviso de dieta 100%.
-- 1) alunos.horarios = { treino: "18:00", ref: [{ h: "12:30", t: "Almoço", i: 2 }] }. O app grava pelo código (aluno_horarios).
--    "ref" é a cópia das refeições que o app mostra (vale para o plano próprio); a função prefere o plano do profissional.
-- 2) lembretes_feitos: o que a agenda já mandou no dia (nunca repete a mesma refeição/treino no mesmo dia).
-- 3) eventos tipo 'dieta100': uma vez por dia, quando o aluno marca todas as refeições e bate a água.
--    Vira item no histórico do painel e notificação no celular do profissional (a função "avisar" com o token).
-- 4) pg_cron 'lembrete-agenda' a cada 15 min. Para desligar: select cron.unschedule('lembrete-agenda');

alter table public.alunos add column if not exists horarios jsonb not null default '{}'
  check (jsonb_typeof(horarios) = 'object' and pg_column_size(horarios) < 4000);

-- p_h nulo = só ler; com objeto = salvar (só os campos conhecidos) e devolver
create or replace function public.aluno_horarios(p_token uuid, p_h jsonb default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r jsonb; tr text; refs jsonb := '[]';
begin
  if p_h is not null then
    if jsonb_typeof(p_h) <> 'object' then raise exception 'horários inválidos'; end if;
    tr := coalesce(p_h ->> 'treino', '');
    if tr <> '' and tr !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then raise exception 'horário do treino inválido'; end if;
    if jsonb_typeof(p_h -> 'ref') = 'array' then
      -- i = posição da refeição no app (para saber se ela já foi marcada no dia)
      select coalesce(jsonb_agg(jsonb_build_object('h', x ->> 'h', 't', left(coalesce(x ->> 't', ''), 40), 'i', o - 1) order by o), '[]') into refs
      from jsonb_array_elements(p_h -> 'ref') with ordinality as s(x, o)
      where o <= 12 and (x ->> 'h') ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$';
    end if;
    update alunos set horarios = jsonb_build_object('treino', tr, 'ref', refs) where token = p_token returning horarios into r;
  else
    select horarios into r from alunos where token = p_token;
  end if;
  if r is null then raise exception 'link inválido'; end if;
  return r;
end $$;
revoke all on function public.aluno_horarios(uuid, jsonb) from public;
grant execute on function public.aluno_horarios(uuid, jsonb) to anon, authenticated;

create table if not exists public.lembretes_feitos (
  aluno_id uuid not null references public.alunos on delete cascade,
  dia date not null,
  chave text not null,                       -- 'ref:12:30', 'treino:18:00'
  criado timestamptz not null default now(),
  primary key (aluno_id, dia, chave)
);
alter table public.lembretes_feitos enable row level security;  -- sem regra: só a função "avisar" (chave de serviço)
revoke all on public.lembretes_feitos from anon, authenticated;
grant all on public.lembretes_feitos to service_role;

-- dieta 100% no histórico (uma linha por aluno por dia)
alter table public.eventos drop constraint if exists eventos_tipo_check;
alter table public.eventos add constraint eventos_tipo_check check (tipo in ('treino', 'fora', 'peso', 'anamnese', 'pedido', 'acesso', 'dieta100'));
create unique index if not exists eventos_dieta100_dia on public.eventos (aluno_id, (dados ->> 'dia')) where tipo = 'dieta100';

-- o dia fechou 100%? (todas as refeições do plano marcadas e água na meta; sem meta de água, conta só as refeições)
create or replace function public.dia_100(d jsonb) returns boolean language sql immutable as $$
  select coalesce((d ->> 'ref')::int, 0) > 0
     and (select count(distinct v) from jsonb_array_elements_text(case when jsonb_typeof(d -> 'comi') = 'array' then d -> 'comi' else '[]' end) v
          where v ~ '^[0-9]+$' and v::int < (d ->> 'ref')::int) >= (d ->> 'ref')::int
     and (coalesce((d ->> 'meta')::numeric, 0) <= 0 or coalesce((d ->> 'agua')::numeric, 0) >= (d ->> 'meta')::numeric)
$$;

-- mesmo aluno_dia do 006, agora avisando o profissional quando o dia de hoje fecha 100% (uma vez só)
create or replace function public.aluno_dia(p_token uuid, p_dia date, p_dados jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare a alunos; n int;
begin
  select * into a from alunos where token = p_token;
  if a.id is null then raise exception 'link inválido'; end if;
  if p_dia < current_date - 7 or p_dia > current_date + 1 then raise exception 'dia fora do período'; end if;
  if pg_column_size(p_dados) > 4000 then raise exception 'dados grandes demais'; end if;
  insert into dias (aluno_id, conta_id, dia, dados) values (a.id, a.conta_id, p_dia, coalesce(p_dados, '{}'))
  on conflict (aluno_id, dia) do update set dados = excluded.dados, editado = now();

  begin -- o aviso nunca pode impedir o dia de ser salvo
    if p_dia = (now() at time zone 'America/Bahia')::date and public.dia_100(p_dados) and coalesce(a.plano ->> 'eu', '') not in ('true', '1') then
      insert into eventos (aluno_id, conta_id, tipo, dados)
        values (a.id, a.conta_id, 'dieta100', jsonb_build_object('dia', p_dia, 'ref', (p_dados ->> 'ref')::int, 'quando', (extract(epoch from now()) * 1000)::bigint))
        on conflict (aluno_id, (dados ->> 'dia')) where tipo = 'dieta100' do nothing;
      get diagnostics n = row_count;
      if n > 0 then   -- primeira vez hoje: a função "avisar" manda para o celular do profissional
        perform net.http_post(url := 'https://vhqpthvnsfewhmryjzgq.supabase.co/functions/v1/avisar',
          headers := '{"Content-Type":"application/json"}'::jsonb, body := jsonb_build_object('token', a.token));
      end if;
    end if;
  exception when others then
    raise warning 'aviso dieta100: %', sqlerrm;
  end;
end $$;
revoke all on function public.aluno_dia(uuid, date, jsonb) from public;
grant execute on function public.aluno_dia(uuid, date, jsonb) to anon, authenticated;

-- (ligar só DEPOIS do deploy da função nova: a antiga trataria "agenda" como lembrete da manhã)
-- agenda: a cada 15 min a função manda o lembrete de quem tem refeição ou treino naquela janela (fuso America/Bahia)
select cron.unschedule('lembrete-agenda') where exists (select 1 from cron.job where jobname = 'lembrete-agenda');
select cron.schedule('lembrete-agenda', '*/15 * * * *', $$
  select net.http_post(url := 'https://vhqpthvnsfewhmryjzgq.supabase.co/functions/v1/avisar', headers := '{"Content-Type":"application/json"}'::jsonb,
    body := jsonb_build_object('lembrete', 'agenda', 'segredo', (select segredo from public.push_cfg where id = 1)))
$$);
